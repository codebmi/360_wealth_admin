import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Microsoft Graph API configuration
// All values must be set via environment variables
const TENANT_ID = process.env.TENANT_ID
const CLIENT_ID = process.env.CLIENT_ID
const CLIENT_SECRET = process.env.CLIENT_SECRET
const SHAREPOINT_SITE_ID = process.env.SHAREPOINT_SITE_ID

async function getGraphAccessToken(): Promise<string> {
  if (!TENANT_ID || !CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('Missing required Microsoft Graph API credentials. Please set TENANT_ID, CLIENT_ID, and CLIENT_SECRET environment variables.')
  }
  
  const url = `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    scope: 'https://graph.microsoft.com/.default',
    grant_type: 'client_credentials',
  })

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  })

  if (!response.ok) {
    throw new Error(`Failed to get access token: ${response.statusText}`)
  }

  const data = await response.json()
  return data.access_token
}

async function listSharePointFiles(folderPath: string = '/PWN'): Promise<{
  files: Array<{ name: string; id: string; size: number; modified: string; webUrl: string; isFolder: boolean }>
  folders: Array<{ name: string; id: string; modified: string; webUrl: string; path: string }>
}> {
  if (!SHAREPOINT_SITE_ID) {
    throw new Error('Missing SHAREPOINT_SITE_ID environment variable.')
  }
  
  const accessToken = await getGraphAccessToken()
  const url = `https://graph.microsoft.com/v1.0/sites/${SHAREPOINT_SITE_ID}/drive/root:${folderPath}:/children`
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    throw new Error(`Failed to list files: ${response.statusText}`)
  }

  const data = await response.json()
  const items = data.value || []
  
  const files = items
    .filter((item: any) => !item.folder)
    .map((item: any) => ({
      name: item.name,
      id: item.id,
      size: item.size || 0,
      modified: item.lastModifiedDateTime,
      webUrl: item.webUrl,
      isFolder: false,
    }))
  
  const folders = items
    .filter((item: any) => item.folder)
    .map((item: any) => ({
      name: item.name,
      id: item.id,
      modified: item.lastModifiedDateTime,
      webUrl: item.webUrl,
      path: `${folderPath}/${item.name}`,
    }))
  
  return { files, folders }
}

export async function GET(request: NextRequest) {
  try {
    // Verify user is authenticated
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get folder path from query params (default: /PWN)
    const searchParams = request.nextUrl.searchParams
    const folderPath = searchParams.get('folder') || '/PWN'

    const result = await listSharePointFiles(folderPath)
    
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error listing SharePoint files:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to list files' },
      { status: 500 }
    )
  }
}

