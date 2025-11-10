#!/usr/bin/env node

/**
 * Migration Script: Flutter Questions to Supabase
 * 
 * This script migrates all hardcoded questions from the Flutter app
 * into the Supabase database for dynamic management.
 * 
 * Usage: node scripts/migrate-questions.js
 */

const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

// Define all questions from Flutter app
const questionsData = [
  // ========================================
  // EIGEN WONING (Own Home)
  // ========================================
  {
    category: 'eigenWoning',
    questions: [
      {
        key: 'eigen_woning_omschrijving',
        text: 'Wat is de omschrijving?',
        description: 'Geef een korte omschrijving van uw woning, bijvoorbeeld het adres of een herkenbare naam.',
        input_type: 'text',
        is_required: true,
        is_extra: false,
        placeholder: 'Bijvoorbeeld: Hoofdverblijf Amsterdam',
        order: 1
      },
      {
        key: 'eigen_woning_woz_waarde',
        text: 'Wat is de WOZ waarde?',
        description: 'De WOZ waarde van uw woning staat op uw WOZ-beschikking of is te vinden via de website van uw gemeente.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 2
      },
      {
        key: 'eigen_woning_hypotheek',
        text: 'Hoe hoog is de hypotheekschuld?',
        description: 'Het restant van uw hypotheek dat u nog moet aflossen. Dit bedrag staat op uw hypotheekovereenkomst.',
        input_type: 'currency',
        is_required: false,
        is_extra: false,
        order: 3
      },
      {
        key: 'eigen_woning_uitgaven',
        text: 'Wat zijn de verwachte uitgaven?',
        description: 'De woonlasten zoals hypotheek, verzekeringen, onderhoud, en vaste lasten.',
        input_type: 'recurring_amount',
        is_required: false,
        is_extra: true,
        order: 4,
        validation_rules: {
          has_period: true,
          fields: {
            amount: 'uitgaven',
            frequency: 'uitgavenFrequency',
            period_from: 'uitgavenPeriodeVanJaar',
            period_to: 'uitgavenPeriodeTotJaar'
          }
        }
      }
    ]
  },
  // ========================================
  // ONROEREND GOED (Real Estate)
  // ========================================
  {
    category: 'onroerendGoed',
    questions: [
      {
        key: 'onroerend_goed_omschrijving',
        text: 'Wat is de omschrijving?',
        description: 'Geef een herkenbare naam voor dit onroerend goed.',
        input_type: 'text',
        is_required: true,
        is_extra: false,
        placeholder: 'Bijvoorbeeld: Vakantiewoning Spanje',
        order: 1
      },
      {
        key: 'onroerend_goed_woz_waarde',
        text: 'Wat is de WOZ waarde?',
        description: 'De getaxeerde waarde van dit onroerend goed volgens de gemeente.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 2
      },
      {
        key: 'onroerend_goed_hypotheek',
        text: 'Hoe hoog is de hypotheekschuld?',
        description: 'Het resterende hypotheekbedrag dat nog op dit pand rust.',
        input_type: 'currency',
        is_required: false,
        is_extra: false,
        order: 3
      },
      {
        key: 'onroerend_goed_huuropbrengsten',
        text: 'Wat zijn de huuropbrengsten?',
        description: 'De huurinkomsten die u ontvangt van dit onroerend goed.',
        input_type: 'recurring_amount',
        is_required: false,
        is_extra: true,
        order: 4,
        validation_rules: {
          has_period: true,
          fields: {
            amount: 'huuropbrengsten',
            frequency: 'huuropbrengstenFrequency',
            period_from: 'huurPeriodeVanJaar',
            period_to: 'huurPeriodeTotJaar'
          }
        }
      },
      {
        key: 'onroerend_goed_uitgaven',
        text: 'Wat zijn de verwachte uitgaven?',
        description: 'De kosten zoals onderhoud, verzekeringen, belastingen.',
        input_type: 'recurring_amount',
        is_required: false,
        is_extra: true,
        order: 5,
        validation_rules: {
          has_period: true,
          fields: {
            amount: 'uitgaven',
            frequency: 'uitgavenFrequency',
            period_from: 'uitgavenPeriodeVanJaar',
            period_to: 'uitgavenPeriodeTotJaar'
          }
        }
      }
    ]
  },
  // ========================================
  // SPAARGELD (Savings)
  // ========================================
  {
    category: 'spaargeld',
    questions: [
      {
        key: 'spaargeld_omschrijving',
        text: 'Geef een omschrijving van uw spaarrekening',
        description: 'Geef een herkenbare naam voor deze spaarrekening.',
        input_type: 'text',
        is_required: false,
        is_extra: false,
        placeholder: 'Bijvoorbeeld: ABN AMRO Spaarrekening',
        order: 1
      },
      {
        key: 'spaargeld_bedrag',
        text: 'Wat is het bedrag aan spaargeld?',
        description: 'Het totale saldo van deze spaarrekening of deposito.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 2
      },
      {
        key: 'spaargeld_inkomsten',
        text: 'Wat zijn de verwachte inkomsten?',
        description: 'Welke inkomsten verwacht u',
        input_type: 'percentage_or_amount',
        is_required: false,
        is_extra: true,
        order: 3,
        validation_rules: {
          has_period: true,
          fields: {
            type: 'extraInkomstenType',
            value: 'extraInkomstenWaarde',
            period_from: 'inkomstenPeriodeVanJaar',
            period_to: 'inkomstenPeriodeTotJaar'
          }
        }
      },
      {
        key: 'spaargeld_onttrekkingen',
        text: 'Wat zijn de verwachte onttrekkingen?',
        description: 'Bedragen die u verwacht op te nemen van deze spaarrekening.',
        input_type: 'recurring_amount',
        is_required: false,
        is_extra: true,
        order: 4,
        validation_rules: {
          has_period: true,
          fields: {
            amount: 'uitgaven',
            frequency: 'uitgavenFrequency',
            period_from: 'uitgavenPeriodeVanJaar',
            period_to: 'uitgavenPeriodeTotJaar'
          }
        }
      }
    ]
  },
  // ========================================
  // EFFECTENPORTEFEUILLES (Securities Portfolio)
  // ========================================
  {
    category: 'effectenportefeuilles',
    questions: [
      {
        key: 'effecten_omschrijving',
        text: 'Geef een omschrijving van uw effectenportefeuille',
        description: 'Geef een herkenbare naam voor deze portefeuille.',
        input_type: 'text',
        is_required: false,
        is_extra: false,
        placeholder: 'Bijvoorbeeld: ABN AMRO Beleggingsrekening',
        order: 1
      },
      {
        key: 'effecten_aandelen',
        text: 'Hoeveel aandelen bevat de portefeuille?',
        description: 'De marktwaarde van uw aandelen, fondsen en andere equity beleggingen binnen deze portefeuille.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 2
      },
      {
        key: 'effecten_obligaties',
        text: 'Hoeveel obligaties bevat de portefeuille?',
        description: 'De marktwaarde van uw obligaties, vastrentende waarden en deposito\'s binnen deze portefeuille.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 3
      },
      {
        key: 'effecten_liquiditeiten',
        text: 'Hoeveel liquiditeiten bevat de portefeuille?',
        description: 'Het bedrag aan cash, geldmarktfondsen of andere direct beschikbare middelen.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 4
      },
      {
        key: 'effecten_rendement',
        text: 'Wat is het verwachte netto rendement?',
        description: 'Het verwachte rendement dat u ontvangt op deze belegging.',
        input_type: 'percentage_or_amount',
        is_required: false,
        is_extra: true,
        order: 5,
        validation_rules: {
          has_period: true,
          fields: {
            type: 'extraInkomstenType',
            value: 'extraInkomstenWaarde',
            period_from: 'inkomstenPeriodeVanJaar',
            period_to: 'inkomstenPeriodeTotJaar'
          }
        }
      }
    ]
  },
  // ========================================
  // PRIVATE MARKETS (Private Equity/Unlisted Investments)
  // ========================================
  {
    category: 'privateMarkets',
    questions: [
      {
        key: 'private_markets_omschrijving',
        text: 'Geef de omschrijving',
        description: 'Geef een herkenbare naam voor deze private market belegging.',
        input_type: 'text',
        is_required: true,
        is_extra: false,
        placeholder: 'Bijvoorbeeld: Private Equity Fund XYZ',
        order: 1
      },
      {
        key: 'private_markets_waarde',
        text: 'Wat is de waarde?',
        description: 'De huidige marktwaarde of ingeschatte waarde van deze belegging.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 2
      },
      {
        key: 'private_markets_rendement',
        text: 'Wat zijn de verwachte inkomsten?',
        description: 'Het verwachte rendement dat u ontvangt op deze belegging.',
        input_type: 'percentage_or_amount',
        is_required: false,
        is_extra: true,
        order: 3,
        validation_rules: {
          has_period: true,
          fields: {
            type: 'extraInkomstenType',
            value: 'extraInkomstenWaarde',
            frequency: 'inkomstenFrequency',
            period_from: 'inkomstenPeriodeVanJaar',
            period_to: 'inkomstenPeriodeTotJaar'
          }
        }
      }
    ]
  },
  // ========================================
  // OVERIGE BEZITTINGEN (Other Assets)
  // ========================================
  {
    category: 'overigeBezittingen',
    questions: [
      {
        key: 'overige_bezittingen_omschrijving',
        text: 'Geef een omschrijving',
        description: 'Geef een herkenbare naam voor deze bezitting.',
        input_type: 'text',
        is_required: true,
        is_extra: false,
        placeholder: 'Bijvoorbeeld: Kunstcollectie',
        order: 1
      },
      {
        key: 'overige_bezittingen_waarde',
        text: 'Wat is de waarde?',
        description: 'De huidige getaxeerde of geschatte waarde van deze bezitting.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 2
      },
      {
        key: 'overige_bezittingen_rendement',
        text: 'Wat zijn de verwachte inkomsten?',
        description: 'Het verwachte rendement dat u ontvangt op deze bezitting.',
        input_type: 'percentage_or_amount',
        is_required: false,
        is_extra: true,
        order: 3,
        validation_rules: {
          has_period: true,
          fields: {
            type: 'extraInkomstenType',
            value: 'extraInkomstenWaarde',
            frequency: 'inkomstenFrequency',
            period_from: 'inkomstenPeriodeVanJaar',
            period_to: 'inkomstenPeriodeTotJaar'
          }
        }
      }
    ]
  },
  // ========================================
  // SCHULDEN (Debts/Liabilities)
  // ========================================
  {
    category: 'schulden',
    questions: [
      {
        key: 'schulden_omschrijving',
        text: 'Wat is de omschrijving van uw schuld?',
        description: 'Geef een herkenbare naam voor deze schuld.',
        input_type: 'text',
        is_required: true,
        is_extra: false,
        placeholder: 'Bijvoorbeeld: Persoonlijke lening',
        order: 1
      },
      {
        key: 'schulden_waarde',
        text: 'Wat is de schuld waarde?',
        description: 'Het totale openstaande bedrag van deze schuld.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 2
      },
      {
        key: 'schulden_uitgaven',
        text: 'Wat zijn de verwachte uitgaven van uw schuld?',
        description: 'De maandelijkse of jaarlijkse aflossing en rentelasten.',
        input_type: 'recurring_amount',
        is_required: false,
        is_extra: true,
        order: 3,
        validation_rules: {
          has_period: true,
          fields: {
            amount: 'uitgaven',
            frequency: 'uitgavenFrequency',
            period_from: 'periodeVanJaar',
            period_to: 'periodeTotJaar'
          }
        }
      }
    ]
  },
  // ========================================
  // ONDERNEMINGEN (Business/Enterprises)
  // ========================================
  {
    category: 'ondernemingen',
    questions: [
      {
        key: 'ondernemingen_naam',
        text: 'Wat is de naam van de onderneming?',
        description: 'De officiële naam van uw onderneming.',
        input_type: 'text',
        is_required: true,
        is_extra: false,
        placeholder: 'Bijvoorbeeld: Mijn BV',
        order: 1
      },
      {
        key: 'ondernemingen_eigen_vermogen',
        text: 'Wat is het eigen vermogen (inclusief reserves)?',
        description: 'Het totale eigen vermogen van de onderneming volgens de laatste balans.',
        input_type: 'currency',
        is_required: true,
        is_extra: false,
        order: 2
      },
      {
        key: 'ondernemingen_inkomsten',
        text: 'Wat zijn de verwachte inkomsten?',
        description: 'De winst of uitkering die u verwacht uit de onderneming.',
        input_type: 'recurring_amount',
        is_required: false,
        is_extra: true,
        order: 3,
        validation_rules: {
          has_period: true,
          fields: {
            amount: 'inkomsten',
            frequency: 'inkomstenFrequency',
            period_from: 'inkomstenPeriodeVanJaar',
            period_to: 'inkomstenPeriodeTotJaar'
          }
        }
      },
      {
        key: 'ondernemingen_uitgaven',
        text: 'Wat zijn de verwachte uitgaven?',
        description: 'De bedrijfskosten en investeringen die u uit de onderneming onttrekt.',
        input_type: 'recurring_amount',
        is_required: false,
        is_extra: true,
        order: 4,
        validation_rules: {
          has_period: true,
          fields: {
            amount: 'uitgaven',
            frequency: 'uitgavenFrequency',
            period_from: 'uitgavenPeriodeVanJaar',
            period_to: 'uitgavenPeriodeTotJaar'
          }
        }
      }
    ]
  },
]

async function migrate() {
  console.log('🚀 Starting migration...\n')

  try {
    // Get all categories
    const { data: categories, error: catError } = await supabase
      .from('categories')
      .select('*')

    if (catError) throw catError

    let totalQuestions = 0

    for (const categoryData of questionsData) {
      const category = categories.find(c => c.name === categoryData.category)
      
      if (!category) {
        console.warn(`⚠️  Category ${categoryData.category} not found, skipping...`)
        continue
      }

      console.log(`📂 Processing ${category.display_name}...`)

      for (const question of categoryData.questions) {
        // Check if question already exists
        const { data: existing } = await supabase
          .from('questions')
          .select('id')
          .eq('question_key', question.key)
          .single()

        if (existing) {
          console.log(`   ⏭️  Question "${question.text}" already exists, skipping`)
          continue
        }

        // Insert question
        const { error: insertError } = await supabase
          .from('questions')
          .insert([{
            category_id: category.id,
            question_key: question.key,
            question_text: question.text,
            description: question.description,
            input_type: question.input_type,
            is_required: question.is_required,
            is_extra_question: question.is_extra,
            order_index: question.order,
            placeholder: question.placeholder || null,
            validation_rules: {},
            conditions: {},
            is_active: true
          }])

        if (insertError) {
          console.error(`   ❌ Error inserting question: ${insertError.message}`)
          continue
        }

        console.log(`   ✅ Migrated: ${question.text}`)
        totalQuestions++
      }

      console.log('')
    }

    console.log(`\n🎉 Migration completed successfully!`)
    console.log(`   Total questions migrated: ${totalQuestions}`)
  } catch (error) {
    console.error('❌ Migration failed:', error.message)
    process.exit(1)
  }
}

migrate()

