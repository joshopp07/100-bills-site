window.TOWN_MAP_DATA = {
  "version": 1,
  "bounds": [
    0,
    0,
    4800,
    3300
  ],
  "places": [
    {
      "id": "place-01",
      "number": 1,
      "name": "Emergency room",
      "shortName": "Emergency room",
      "kind": "hospital",
      "region": "Downtown",
      "rect": [
        2400,
        1210,
        2580,
        1310
      ],
      "promise": 1,
      "bills": [
        "emergencycare"
      ],
      "amendments": [],
      "provisions": [
        "emergencycare:ground-ambulance-cost-protection",
        "emergencycare:emergency-facility-certification",
        "emergencycare:national-medical-transfer-line"
      ],
      "minor": false,
      "landmark": true,
      "icon": "hospital",
      "aliases": [
        "Emergency room and ambulance bay",
        "Hospital / ER"
      ],
      "tagline": "Ambulances covered"
    },
    {
      "id": "place-02",
      "number": 2,
      "name": "Hospital ward",
      "shortName": "Hospital ward",
      "kind": "hospital",
      "region": "Downtown",
      "rect": [
        2310,
        1070,
        2460,
        1190
      ],
      "promise": 1,
      "bills": [
        "benefits",
        "hospitals"
      ],
      "amendments": [],
      "provisions": [
        "hospitals:hospital-readiness-payments-and-outpatient-facility-fees",
        "benefits:concurrent-hospice-and-terminal-illness-treatment",
        "benefits:observation-status-patient-cost-parity",
        "benefits:skilled-nursing-care-without-prior-hospital-stay",
        "hospitals:charity-care-eligibility-before-debt-collection"
      ],
      "minor": true,
      "landmark": false,
      "icon": "hospital",
      "aliases": [
        "Hospital wards and transfer desk",
        "Hospital wards"
      ],
      "tagline": "Stays open"
    },
    {
      "id": "place-03",
      "number": 3,
      "name": "Patient safety office",
      "shortName": "Patient safety office",
      "kind": "hospital",
      "region": "Downtown",
      "rect": [
        2480,
        1070,
        2600,
        1180
      ],
      "promise": 1,
      "bills": [
        "injury"
      ],
      "amendments": [],
      "provisions": [
        "injury:avoidable-patient-injury-compensation-without-negligence",
        "injury:deidentified-compensated-injury-learning-records"
      ],
      "minor": true,
      "landmark": false,
      "icon": "heart-pulse",
      "aliases": [
        "Patient help & safety department",
        "Hospital patient-help and safety office",
        "Patient help"
      ],
      "tagline": "Faster compensation for medical injury"
    },
    {
      "id": "place-04",
      "number": 4,
      "name": "Maternity unit",
      "shortName": "Maternity",
      "kind": "hospital",
      "region": "Downtown",
      "rect": [
        2300,
        980,
        2450,
        1050
      ],
      "promise": 1,
      "bills": [
        "comprehensive-birth-control-pregnancy-and-abortion-care-act",
        "maternal",
        "paid-family-and-medical-leave-act",
        "prosperity"
      ],
      "amendments": [],
      "provisions": [
        "paid-family-and-medical-leave-act:paid-new-child-leave-duration-and-wage-replacement",
        "prosperity:automatic-citizen-newborn-investment-account-seed",
        "maternal:certified-life-or-physical-health-pregnancy-treatment",
        "comprehensive-birth-control-pregnancy-and-abortion-care-act:pregnancy-year-medical-coverage"
      ],
      "minor": true,
      "landmark": false,
      "icon": "baby",
      "tagline": "Paid family leave"
    },
    {
      "id": "place-05",
      "number": 5,
      "name": "Medical clinic",
      "shortName": "Medical clinic",
      "kind": "clinic",
      "region": "Westside neighborhoods",
      "rect": [
        2010,
        1590,
        2150,
        1700
      ],
      "promise": 1,
      "bills": [
        "conduct",
        "plans"
      ],
      "amendments": [],
      "provisions": [
        "conduct:specialty-clinician-denial-review",
        "plans:medicare-provider-participation-across-all-plans",
        "conduct:new-patient-directory-reliance-cost-protection"
      ],
      "minor": false,
      "landmark": false,
      "icon": "stethoscope",
      "tagline": "Higher bar for insurance denials",
      "aliases": [
        "Neighborhood medical clinic"
      ]
    },
    {
      "id": "place-06",
      "number": 6,
      "name": "Dentist",
      "shortName": "Dentist",
      "kind": "clinic",
      "region": "Westside neighborhoods",
      "rect": [
        2230,
        1550,
        2360,
        1660
      ],
      "promise": 1,
      "bills": [
        "benefits"
      ],
      "amendments": [],
      "provisions": [
        "benefits:medicare-dental-vision-and-hearing-coverage"
      ],
      "minor": false,
      "landmark": false,
      "icon": "smile-plus",
      "tagline": "Covered by Medicare"
    },
    {
      "id": "place-07",
      "number": 7,
      "name": "Pharmacy",
      "shortName": "Pharmacy",
      "kind": "pharmacy",
      "region": "Westside neighborhoods",
      "rect": [
        2240,
        1760,
        2370,
        1830
      ],
      "promise": 1,
      "bills": [
        "conduct",
        "drugs"
      ],
      "amendments": [],
      "provisions": [
        "drugs:expanded-medicare-drug-price-negotiation",
        "conduct:pharmacy-benefit-manager-fixed-fee-and-pass-through"
      ],
      "minor": false,
      "landmark": false,
      "icon": "pill",
      "tagline": "Negotiated prices"
    },
    {
      "id": "place-08",
      "number": 8,
      "name": "Mental health crisis center",
      "shortName": "Crisis center",
      "kind": "clinic",
      "region": "Eastside neighborhoods",
      "rect": [
        3070,
        1950,
        3210,
        2040
      ],
      "promise": 1,
      "bills": [
        "mental-health-and-addiction-act"
      ],
      "amendments": [],
      "provisions": [
        "mental-health-and-addiction-act:permanent-crisis-line-funding-and-crisis-care-parity"
      ],
      "minor": false,
      "landmark": false,
      "icon": "brain",
      "tagline": "Expanded access"
    },
    {
      "id": "place-09",
      "number": 9,
      "name": "Veterans Affairs clinic",
      "shortName": "Veterans Affairs clinic",
      "kind": "clinic",
      "region": "Eastside neighborhoods",
      "rect": [
        3500,
        1760,
        3640,
        1870
      ],
      "promise": 1,
      "bills": [
        "communityviolence",
        "military"
      ],
      "amendments": [],
      "provisions": [
        "military:military-separation-treatment-continuity",
        "communityviolence:clinical-free-firearm-storage-device-distribution"
      ],
      "minor": false,
      "landmark": false,
      "icon": "stethoscope",
      "aliases": [
        "Veterans’ clinic"
      ],
      "tagline": "Smoother transition after service"
    },
    {
      "id": "place-10",
      "number": 10,
      "name": "Indian Health Service clinic",
      "shortName": "Indian Health Service clinic",
      "kind": "clinic",
      "region": "Westside neighborhoods",
      "rect": [
        1470,
        1580,
        1620,
        1690
      ],
      "promise": 1,
      "bills": [
        "tribal"
      ],
      "amendments": [],
      "provisions": [
        "tribal:permanent-full-tribal-health-funding"
      ],
      "minor": false,
      "landmark": false,
      "icon": "stethoscope",
      "aliases": [
        "Tribal health clinic",
        "Tribal clinic",
        "Indian Health Services clinic"
      ],
      "tagline": "Fully funded"
    },
    {
      "id": "place-11",
      "number": 11,
      "name": "Reproductive health clinic",
      "shortName": "Reproductive clinic",
      "kind": "clinic",
      "region": "Eastside neighborhoods",
      "rect": [
        2720,
        1510,
        2870,
        1630
      ],
      "promise": 1,
      "bills": [
        "comprehensive-birth-control-pregnancy-and-abortion-care-act"
      ],
      "amendments": [],
      "provisions": [
        "comprehensive-birth-control-pregnancy-and-abortion-care-act:medicare-birth-control-abortion-coverage-and-program-funding-exception",
        "comprehensive-birth-control-pregnancy-and-abortion-care-act:previability-abortion-access"
      ],
      "minor": false,
      "landmark": false,
      "icon": "heart-pulse",
      "tagline": "Free birth control"
    },
    {
      "id": "place-12",
      "number": 12,
      "name": "Health insurance office",
      "shortName": "Health insurance",
      "kind": "office",
      "region": "Eastside neighborhoods",
      "rect": [
        3330,
        1500,
        3470,
        1620
      ],
      "promise": 3,
      "bills": [
        "federalism",
        "integration",
        "plans"
      ],
      "amendments": [],
      "provisions": [
        "integration:automatic-lifetime-medicare-and-job-coverage-continuity",
        "plans:private-medicare-full-benefit-and-access-parity",
        "federalism:federal-assumption-of-medicaid-cost"
      ],
      "minor": false,
      "landmark": false,
      "icon": "heart-pulse",
      "tagline": "Universal healthcare"
    },
    {
      "id": "place-13",
      "number": 13,
      "name": "Public health department",
      "shortName": "Public health department",
      "kind": "clinic",
      "region": "Eastside neighborhoods",
      "rect": [
        3300,
        1960,
        3450,
        2080
      ],
      "promise": 3,
      "bills": [
        "publichealth"
      ],
      "amendments": [],
      "provisions": [
        "publichealth:permanent-foundational-public-health-funding-and-protected-reporting",
        "publichealth:fixed-scientific-adviser-terms-and-for-cause-removal"
      ],
      "minor": false,
      "landmark": false,
      "icon": "stethoscope",
      "aliases": [
        "Public health department and vaccine clinic",
        "Public health"
      ],
      "tagline": "Strengthened"
    },
    {
      "id": "place-14",
      "number": 14,
      "name": "Family home",
      "shortName": "Family home",
      "kind": "house",
      "region": "Westside neighborhoods",
      "rect": [
        1770,
        1880,
        1900,
        1960
      ],
      "promise": 2,
      "bills": [
        "data",
        "grid",
        "individual-tax-fairness-act",
        "longtermcare",
        "privacy"
      ],
      "amendments": [],
      "provisions": [
        "individual-tax-fairness-act:unemployment-responsive-tax-system-household-payment",
        "longtermcare:institutional-to-home-care-coverage-parity-with-cost-tolerance",
        "grid:isolated-vehicle-to-home-power-permit-exemption",
        "privacy:single-data-broker-deletion-request-with-expedited-threat-path",
        "data:judicial-warrant-for-federal-home-entry"
      ],
      "minor": false,
      "landmark": false,
      "icon": "house",
      "aliases": [
        "Family home, porch, and garage"
      ],
      "tagline": "Making ends meet"
    },
    {
      "id": "place-15",
      "number": 15,
      "name": "Teenager’s bedroom",
      "shortName": "Teenager’s room",
      "kind": "room",
      "region": "Westside neighborhoods",
      "rect": [
        1910,
        1880,
        1960,
        1920
      ],
      "promise": 2,
      "bills": [
        "ai-safety-act",
        "childhood-independence-act"
      ],
      "amendments": [],
      "provisions": [
        "childhood-independence-act:teen-device-age-app-time-advertising-and-social-media-rules",
        "ai-safety-act:child-chatbot-romantic-partner-and-dependence-prohibitions"
      ],
      "minor": true,
      "landmark": false,
      "icon": "smartphone",
      "tagline": "Social media protections"
    },
    {
      "id": "place-16",
      "number": 16,
      "name": "Daycare and pre-K",
      "shortName": "Daycare & pre-K",
      "kind": "school",
      "region": "Westside neighborhoods",
      "rect": [
        2035,
        2150,
        2185,
        2250
      ],
      "promise": 1,
      "bills": [
        "childcare"
      ],
      "amendments": [],
      "provisions": [
        "childcare:child-care-excess-income-copay-formula",
        "childcare:universal-free-pre-kindergarten-seat",
        "childcare:child-care-public-school-compensation-parity",
        "childcare:subsidized-child-care-child-ai-interaction-and-assessment-bar"
      ],
      "minor": false,
      "landmark": true,
      "icon": "baby",
      "tagline": "Affordable child care, free pre-K"
    },
    {
      "id": "place-17",
      "number": 17,
      "name": "Elementary school",
      "shortName": "Elementary school",
      "kind": "school",
      "region": "Westside neighborhoods",
      "rect": [
        2280,
        2150,
        2450,
        2300
      ],
      "promise": 3,
      "bills": [
        "childhood-independence-act",
        "cleanelectricity",
        "dream-act",
        "facilities-access-act",
        "fresh-food-act"
      ],
      "amendments": [],
      "provisions": [
        "childhood-independence-act:elementary-conversational-ai-classroom-grants",
        "fresh-food-act:free-rate-school-meal-reimbursement-at-quarter-identified-share",
        "cleanelectricity:financed-coal-retirement-school-tax-replacement",
        "dream-act:childhood-arrival-permanent-residence-path",
        "facilities-access-act:school-private-changing-option-grants"
      ],
      "minor": false,
      "landmark": true,
      "icon": "school",
      "tagline": "No AI chatbot teachers",
      "aliases": [
        "Elementary school classrooms, cafeteria, and locker room"
      ]
    },
    {
      "id": "place-18",
      "number": 18,
      "name": "Senior center",
      "shortName": "Senior center",
      "kind": "community",
      "region": "Eastside neighborhoods",
      "rect": [
        2800,
        1720,
        2940,
        1830
      ],
      "promise": 1,
      "bills": [
        "longtermcare",
        "on-time-payment-act",
        "peoples-banking-act",
        "social-security-guarantee-act"
      ],
      "amendments": [],
      "provisions": [
        "social-security-guarantee-act:social-security-full-benefit-and-progressive-increase",
        "peoples-banking-act:low-interest-advance-of-next-recurring-federal-benefit",
        "on-time-payment-act:twice-monthly-federal-benefit-installments",
        "longtermcare:paid-family-caregiver-choice-and-tax-exclusion",
        "longtermcare:annual-unpaid-caregiver-respite-minimum"
      ],
      "minor": false,
      "landmark": false,
      "icon": "users-round",
      "tagline": "Social Security secured"
    },
    {
      "id": "place-19",
      "number": 19,
      "name": "Shelter",
      "shortName": "Shelter",
      "kind": "community",
      "region": "Eastside neighborhoods",
      "rect": [
        3070,
        1760,
        3210,
        1870
      ],
      "promise": 1,
      "bills": [
        "free-photo-id-for-voting-and-everyday-life-act",
        "housing-act"
      ],
      "amendments": [],
      "provisions": [
        "housing-act:housing-voucher-entitlement",
        "free-photo-id-for-voting-and-everyday-life-act:mobile-free-photo-identification-at-shelters",
        "housing-act:shared-facility-housing-demonstration"
      ],
      "minor": false,
      "landmark": false,
      "icon": "house",
      "tagline": "More affordable housing"
    },
    {
      "id": "place-20",
      "number": 20,
      "name": "Rental housing",
      "shortName": "Rental housing",
      "kind": "apartments",
      "region": "Westside neighborhoods",
      "rect": [
        2010,
        1790,
        2180,
        1930
      ],
      "promise": 2,
      "bills": [
        "cleanenergyspeed",
        "competition-act",
        "equality-act",
        "floods-and-fires-act",
        "housing-act"
      ],
      "amendments": [],
      "provisions": [
        "competition-act:competitor-private-current-data-pricing-tool-prohibition",
        "housing-act:rental-rent-increase-written-notice",
        "cleanenergyspeed:certified-plug-in-solar-and-residential-lease-access",
        "equality-act:explicit-sexual-orientation-and-gender-identity-housing-protection",
        "floods-and-fires-act:home-flood-fire-risk-and-flood-claims-disclosure"
      ],
      "minor": false,
      "landmark": false,
      "icon": "building-2",
      "aliases": [
        "Apartment building",
        "Apartment building, leasing office, and balconies",
        "Apartments"
      ],
      "tagline": "Ban on pricing collusion"
    },
    {
      "id": "place-21",
      "number": 21,
      "name": "New homes",
      "shortName": "New homes",
      "kind": "housing",
      "region": "Westside neighborhoods",
      "rect": [
        1470,
        2080,
        1620,
        2230
      ],
      "promise": 3,
      "bills": [
        "housing-act",
        "permitting-act"
      ],
      "amendments": [],
      "provisions": [
        "housing-act:missing-middle-backyard-cottage-and-rooming-house-zoning-floor",
        "permitting-act:developed-infill-housing-federal-environmental-review-exclusion"
      ],
      "minor": false,
      "landmark": false,
      "icon": "house",
      "tagline": "More affordable housing",
      "aliases": [
        "New homes and backyard cottages"
      ]
    },
    {
      "id": "place-22",
      "number": 22,
      "name": "Manufactured-home community",
      "shortName": "Manufactured homes",
      "kind": "mobilehomes",
      "region": "Westside neighborhoods",
      "rect": [
        1440,
        1790,
        1610,
        1940
      ],
      "promise": 1,
      "bills": [
        "housing-act"
      ],
      "amendments": [],
      "provisions": [
        "housing-act:manufactured-home-land-lease-and-relocation-protections",
        "housing-act:manufactured-community-resident-offer-matching"
      ],
      "minor": false,
      "landmark": false,
      "icon": "house",
      "tagline": "Protection to stay in your home"
    },
    {
      "id": "place-23",
      "number": 23,
      "name": "Post office",
      "shortName": "Post office",
      "kind": "post",
      "region": "Westside neighborhoods",
      "rect": [
        1750,
        1590,
        1900,
        1690
      ],
      "promise": 3,
      "bills": [
        "comprehensive-birth-control-pregnancy-and-abortion-care-act",
        "johnlewis",
        "peoples-banking-act"
      ],
      "amendments": [],
      "provisions": [
        "peoples-banking-act:free-federal-account-services-at-post-office-windows",
        "comprehensive-birth-control-pregnancy-and-abortion-care-act:comstock-abortion-mail-restrictions-repeal",
        "johnlewis:no-excuse-permanent-mail-voting-and-ballot-return"
      ],
      "minor": false,
      "landmark": true,
      "icon": "mail",
      "tagline": "Free post office banking"
    },
    {
      "id": "place-24",
      "number": 24,
      "name": "Bank",
      "shortName": "Bank",
      "kind": "bank",
      "region": "Downtown",
      "rect": [
        3080,
        1280,
        3210,
        1410
      ],
      "promise": 1,
      "bills": [
        "consumer",
        "prosperity",
        "wall-street-rules-act"
      ],
      "amendments": [],
      "provisions": [
        "prosperity:citizen-retirement-contribution-match-and-default-contribution-subsidy",
        "consumer:free-transparent-credit-score-formula-and-scenarios",
        "wall-street-rules-act:large-bank-enhanced-oversight-threshold",
        "wall-street-rules-act:payment-app-customer-money-protections",
        "wall-street-rules-act:trading-app-leverage-loss-and-performance-disclosure"
      ],
      "minor": false,
      "landmark": false,
      "icon": "landmark",
      "tagline": "Government matches your retirement savings",
      "aliases": [
        "Bank and credit union",
        "Bank & credit union"
      ]
    },
    {
      "id": "place-25",
      "number": 25,
      "name": "Accountant office",
      "shortName": "Accountant office",
      "kind": "office",
      "region": "Downtown",
      "rect": [
        3260,
        1150,
        3370,
        1220
      ],
      "promise": 1,
      "bills": [
        "individual-tax-fairness-act",
        "on-time-payment-act",
        "peaa",
        "simplification",
        "workermobility"
      ],
      "amendments": [],
      "provisions": [
        "peaa:prefilled-proposed-individual-income-tax-return",
        "on-time-payment-act:automatic-large-company-late-small-business-payment-interest",
        "workermobility:noncompete-and-departure-penalty-prohibition",
        "individual-tax-fairness-act:unified-individual-income-tax-schedule-and-carried-interest",
        "simplification:small-business-application-tax-record-verification"
      ],
      "minor": false,
      "landmark": false,
      "icon": "calculator",
      "aliases": [
        "Tax preparer and small-business help desk",
        "Tax & business help",
        "Tax preparation and small business support"
      ],
      "tagline": "IRS prepares your tax return"
    },
    {
      "id": "place-26",
      "number": 26,
      "name": "Electronics store",
      "shortName": "Electronics store",
      "kind": "shop",
      "region": "Eastside neighborhoods",
      "rect": [
        3510,
        1510,
        3640,
        1630
      ],
      "promise": 2,
      "bills": [
        "consumer",
        "platform-competition-act",
        "privacy"
      ],
      "amendments": [],
      "provisions": [
        "consumer:personal-data-price-setting-bar",
        "consumer:subscription-trial-and-price-change-renewed-consent",
        "privacy:profile-based-ad-ban-and-necessary-data-and-individual-rights",
        "platform-competition-act:new-phone-default-app-choice"
      ],
      "minor": false,
      "landmark": false,
      "icon": "smartphone",
      "aliases": [
        "Phone and computer store",
        "Phone store"
      ],
      "tagline": "Surveillance pricing banned"
    },
    {
      "id": "place-27",
      "number": 27,
      "name": "Grocery store",
      "shortName": "Grocery store",
      "kind": "market",
      "region": "Westside neighborhoods",
      "rect": [
        1740,
        1760,
        1920,
        1850
      ],
      "promise": 2,
      "bills": [
        "competition-act",
        "equality-act",
        "farm-to-fork-food-safety-act",
        "foodcompetition",
        "fresh-food-act",
        "no-shutdowns-act"
      ],
      "amendments": [],
      "provisions": [
        "farm-to-fork-food-safety-act:food-ingredient-independent-safety-and-expert-transparency",
        "competition-act:size-triggered-merger-presumption",
        "foodcompetition:statutory-us-meat-origin-label-standard",
        "fresh-food-act:automatic-snap-produce-rebate",
        "equality-act:public-accommodation-sex-orientation-and-gender-identity-protection",
        "no-shutdowns-act:food-benefit-continuity-during-appropriations-lapse"
      ],
      "minor": false,
      "landmark": true,
      "icon": "shopping-basket",
      "aliases": [
        "Grocery store and produce market",
        "Grocery & produce"
      ],
      "tagline": "Safer food"
    },
    {
      "id": "place-28",
      "number": 28,
      "name": "Restaurant",
      "shortName": "Restaurant",
      "kind": "restaurant",
      "region": "Westside neighborhoods",
      "rect": [
        2230,
        1870,
        2370,
        1960
      ],
      "promise": 1,
      "bills": [
        "conduct",
        "minimum-wage-act",
        "ondemandwork",
        "workermobility"
      ],
      "amendments": [],
      "provisions": [
        "minimum-wage-act:tipped-cash-wage-indexing",
        "workermobility:no-poach-contract-voiding",
        "conduct:part-time-employer-health-subsidy-parity",
        "ondemandwork:employee-required-on-call-pay"
      ],
      "minor": false,
      "landmark": false,
      "icon": "utensils",
      "tagline": "Higher minimum wage"
    },
    {
      "id": "place-29",
      "number": 29,
      "name": "Hotel",
      "shortName": "Hotel",
      "kind": "hotel",
      "region": "Downtown",
      "rect": [
        2850,
        715,
        3000,
        810
      ],
      "promise": 1,
      "bills": [
        "consumer"
      ],
      "amendments": [],
      "provisions": [
        "consumer:all-in-consumer-price-statutory-floor"
      ],
      "minor": false,
      "landmark": false,
      "icon": "hotel",
      "tagline": "Honest pricing"
    },
    {
      "id": "place-30",
      "number": 30,
      "name": "Car dealership and service center",
      "shortName": "Car dealership and service center",
      "kind": "auto",
      "region": "Industry and waterfront",
      "rect": [
        3090,
        2575,
        3320,
        2745
      ],
      "promise": 2,
      "bills": [
        "clean-transportation-act",
        "tariff-authority-act"
      ],
      "amendments": [],
      "provisions": [
        "clean-transportation-act:direct-manufacturer-vehicle-sales-service",
        "clean-transportation-act:vehicle-diagnostics-and-calibration-access",
        "tariff-authority-act:light-truck-base-tariff-reduction"
      ],
      "minor": false,
      "landmark": false,
      "icon": "car-front",
      "aliases": [
        "Car dealership and independent repair shop",
        "Car dealer & repair"
      ],
      "tagline": "Fewer markups"
    },
    {
      "id": "place-31",
      "number": 31,
      "name": "Farm store",
      "shortName": "Farm store",
      "kind": "workshop",
      "region": "Westside neighborhoods",
      "rect": [
        1310,
        1250,
        1510,
        1380
      ],
      "promise": 2,
      "bills": [
        "competition-act",
        "foodcompetition",
        "improvisedweapons"
      ],
      "amendments": [],
      "provisions": [
        "competition-act:general-product-repair-resource-parity",
        "improvisedweapons:explosive-precursor-sale-identification",
        "foodcompetition:independent-farm-repair-warranty-protection"
      ],
      "minor": false,
      "landmark": false,
      "icon": "wrench",
      "aliases": [
        "Hardware, farm supplies, and machinery repair",
        "Hardware & farm supplies"
      ],
      "tagline": "Right to repair"
    },
    {
      "id": "place-32",
      "number": 32,
      "name": "Stadium and sports book",
      "shortName": "Stadium and sports book",
      "kind": "stadium",
      "region": "Eastside neighborhoods",
      "rect": [
        3430,
        1000,
        3710,
        1220
      ],
      "promise": 2,
      "bills": [
        "improvisedweapons",
        "sports-betting-act"
      ],
      "amendments": [],
      "provisions": [
        "sports-betting-act:single-actor-betting-and-insider-integrity",
        "sports-betting-act:national-sportsbook-self-exclusion",
        "improvisedweapons:certified-private-venue-counterdrone-authority"
      ],
      "minor": false,
      "landmark": true,
      "icon": "trophy",
      "tagline": "Protections against sports fixing",
      "aliases": [
        "Stadium and sports bar",
        "Stadium & sports bar"
      ]
    },
    {
      "id": "place-33",
      "number": 33,
      "name": "Cannabis dispensary",
      "shortName": "Cannabis dispensary",
      "kind": "shop",
      "region": "Industry and waterfront",
      "rect": [
        3090,
        2870,
        3310,
        2990
      ],
      "promise": 3,
      "bills": [
        "cannabis-regulation-act"
      ],
      "amendments": [],
      "provisions": [
        "cannabis-regulation-act:federal-cannabis-descheduling"
      ],
      "minor": false,
      "landmark": false,
      "icon": "leaf",
      "tagline": "Federal ban repeal"
    },
    {
      "id": "place-34",
      "number": 34,
      "name": "Factory",
      "shortName": "Factory",
      "kind": "factory",
      "region": "Industry and waterfront",
      "rect": [
        2350,
        2580,
        2580,
        2790
      ],
      "promise": 2,
      "bills": [
        "corporate-tax-fairness-act",
        "regulatorytargeting",
        "work-visa-act"
      ],
      "amendments": [],
      "provisions": [
        "corporate-tax-fairness-act:employer-payroll-tax-reduction",
        "regulatorytargeting:routine-federal-safety-inspection-floor",
        "work-visa-act:market-responsive-work-visas-and-portability"
      ],
      "minor": false,
      "landmark": false,
      "icon": "factory",
      "aliases": [
        "Factory and hiring office"
      ],
      "tagline": "Tax code helps hire humans over robots"
    },
    {
      "id": "place-35",
      "number": 35,
      "name": "Online seller",
      "shortName": "Online seller",
      "kind": "warehouse",
      "region": "Industry and waterfront",
      "rect": [
        2710,
        2550,
        2920,
        2750
      ],
      "promise": 1,
      "bills": [
        "minimum-wage-act",
        "platform-competition-act",
        "responsiblecontracting"
      ],
      "amendments": [],
      "provisions": [
        "responsiblecontracting:nonemployee-pay-and-sick-time-floor",
        "minimum-wage-act:federal-minimum-wage-phase-in",
        "platform-competition-act:large-marketplace-own-products-separation"
      ],
      "minor": false,
      "landmark": false,
      "icon": "warehouse",
      "tagline": "Contractor fairness",
      "aliases": [
        "Warehouse and online seller",
        "Warehouse & online seller"
      ]
    },
    {
      "id": "place-36",
      "number": 36,
      "name": "Taxi stand",
      "shortName": "Taxi stand",
      "kind": "taxi",
      "region": "Downtown",
      "rect": [
        2480,
        875,
        2580,
        935
      ],
      "promise": 2,
      "bills": [
        "ondemandwork",
        "paid-family-and-medical-leave-act"
      ],
      "amendments": [],
      "provisions": [
        "ondemandwork:app-worker-elected-exclusive-waiting-pay",
        "paid-family-and-medical-leave-act:paid-leave-recent-earnings-eligibility"
      ],
      "minor": false,
      "landmark": false,
      "icon": "car-front",
      "tagline": "Driver pay fairness",
      "aliases": [
        "Taxi and delivery stand",
        "Taxi & delivery"
      ]
    },
    {
      "id": "place-37",
      "number": 37,
      "name": "Union hall",
      "shortName": "Union hall",
      "kind": "community",
      "region": "Industry and waterfront",
      "rect": [
        2020,
        2440,
        2190,
        2550
      ],
      "promise": 2,
      "bills": [
        "regulatorytargeting",
        "workplace-organizing-act"
      ],
      "amendments": [],
      "provisions": [
        "workplace-organizing-act:union-organizing-dismissal-compensation",
        "regulatorytargeting:worker-organization-safety-report-retaliation",
        "workplace-organizing-act:union-election-voluntary-meetings-strike-protections"
      ],
      "minor": false,
      "landmark": false,
      "icon": "users-round",
      "tagline": "Penalize retaliation against unions"
    },
    {
      "id": "place-38",
      "number": 38,
      "name": "R&D center",
      "shortName": "R&D center",
      "kind": "laboratory",
      "region": "Downtown",
      "rect": [
        3270,
        720,
        3480,
        810
      ],
      "promise": 2,
      "bills": [
        "corporate-tax-fairness-act",
        "cyber-defense-act",
        "research-independence-act"
      ],
      "amendments": [],
      "provisions": [
        "corporate-tax-fairness-act:general-purpose-ai-model-revenue-tax",
        "cyber-defense-act:software-seller-security-duty",
        "research-independence-act:science-grant-independent-review"
      ],
      "minor": false,
      "landmark": false,
      "icon": "flask-conical",
      "aliases": [
        "Software company",
        "Research & development center"
      ],
      "tagline": "An AI tax"
    },
    {
      "id": "place-39",
      "number": 39,
      "name": "AI data center",
      "shortName": "AI data center",
      "kind": "datacenter",
      "region": "Rural outskirts",
      "rect": [
        1220,
        420,
        1430,
        630
      ],
      "promise": 2,
      "bills": [
        "ai-safety-act",
        "grid"
      ],
      "amendments": [],
      "provisions": [
        "ai-safety-act:frontier-ai-testing-and-training-thresholds",
        "grid:large-data-center-water-and-neighbor-noise-limits"
      ],
      "minor": false,
      "landmark": true,
      "icon": "cpu",
      "aliases": [
        "AI testing laboratory and training data center",
        "AI testing center"
      ],
      "tagline": "Independent AI safety testing"
    },
    {
      "id": "place-40",
      "number": 40,
      "name": "College campus",
      "shortName": "College",
      "kind": "college",
      "region": "University campus",
      "rect": [
        2750,
        240,
        3060,
        480
      ],
      "promise": 2,
      "bills": [
        "american-influence-act",
        "college"
      ],
      "amendments": [],
      "provisions": [
        "college:standardized-college-aid-offers",
        "american-influence-act:exchange-program-continuing-funding"
      ],
      "minor": false,
      "landmark": true,
      "icon": "graduation-cap",
      "tagline": "Transparent pricing"
    },
    {
      "id": "place-41",
      "number": 41,
      "name": "Pharmaceutical office",
      "shortName": "Pharmaceutical office",
      "kind": "laboratory",
      "region": "University campus",
      "rect": [
        3170,
        240,
        3490,
        500
      ],
      "promise": 3,
      "bills": [
        "drugs",
        "farm-to-fork-food-safety-act",
        "publichealth",
        "research-independence-act"
      ],
      "amendments": [],
      "provisions": [
        "drugs:independent-generic-drug-version-quality-testing",
        "farm-to-fork-food-safety-act:binding-food-contaminant-limits",
        "publichealth:biosafety-independent-inspection-pandemic-review",
        "research-independence-act:federal-scientist-publication-freedom"
      ],
      "minor": false,
      "landmark": false,
      "icon": "flask-conical",
      "aliases": [
        "Biotech headquarters",
        "Research and testing campus",
        "Research campus",
        "Biotech & pharmaceutical headquarters"
      ],
      "tagline": "Safer medicines"
    },
    {
      "id": "place-42",
      "number": 42,
      "name": "Power plant",
      "shortName": "Power plant",
      "kind": "power",
      "region": "Industry and waterfront",
      "rect": [
        2760,
        2860,
        3020,
        3100
      ],
      "promise": 1,
      "bills": [
        "cleanelectricity"
      ],
      "amendments": [],
      "provisions": [
        "cleanelectricity:monopoly-generation-all-source-procurement",
        "cleanelectricity:coal-plant-worker-transition-benefits",
        "cleanelectricity:power-plant-cold-weather-standard"
      ],
      "minor": false,
      "landmark": true,
      "icon": "plug-zap",
      "aliases": [
        "Power plant, substation, and utility office",
        "Power & utility"
      ],
      "tagline": "Lower electric bills through competition"
    },
    {
      "id": "place-43",
      "number": 43,
      "name": "Solar field",
      "shortName": "Solar field",
      "kind": "solar",
      "region": "Rural outskirts",
      "rect": [
        1100,
        1580,
        1380,
        1760
      ],
      "promise": 1,
      "bills": [
        "cleanenergyspeed"
      ],
      "amendments": [],
      "provisions": [
        "cleanenergyspeed:certified-home-solar-permit-deadline",
        "cleanenergyspeed:developed-site-clean-energy-nepa-exclusion"
      ],
      "minor": false,
      "landmark": false,
      "icon": "sun",
      "aliases": [
        "Solar field and battery site",
        "Solar & batteries"
      ],
      "tagline": "Unleashed"
    },
    {
      "id": "place-44",
      "number": 44,
      "name": "Main Street",
      "shortName": "Main Street",
      "kind": "street",
      "region": "Industry and waterfront",
      "rect": [
        3330,
        2150,
        3410,
        2195
      ],
      "promise": 3,
      "bills": [
        "clean-transportation-act",
        "federalism"
      ],
      "amendments": [],
      "provisions": [
        "clean-transportation-act:vehicle-pedestrian-cyclist-front-end-safety",
        "clean-transportation-act:public-charger-price-and-reliability-disclosure",
        "federalism:highway-program-tax-room-devolution"
      ],
      "minor": false,
      "landmark": false,
      "icon": "plug-zap",
      "aliases": [
        "Main Street crosswalk, roadworks, and chargers",
        "Crosswalk & chargers"
      ],
      "tagline": "Pedestrian safety"
    },
    {
      "id": "place-45",
      "number": 45,
      "name": "Train station",
      "shortName": "Train station",
      "kind": "station",
      "region": "Downtown",
      "rect": [
        2630,
        870,
        2850,
        940
      ],
      "promise": 3,
      "bills": [
        "fast-trains-act",
        "permitting-act"
      ],
      "amendments": [],
      "provisions": [
        "fast-trains-act:fast-intercity-train-service-floor",
        "permitting-act:exempted-repair-site-check"
      ],
      "minor": false,
      "landmark": true,
      "icon": "train-front",
      "tagline": "Fast trains",
      "aliases": [
        "Train station and construction corridor"
      ]
    },
    {
      "id": "place-46",
      "number": 46,
      "name": "Airport",
      "shortName": "Airport",
      "kind": "airport",
      "region": "Airport",
      "rect": [
        400,
        2580,
        650,
        2720
      ],
      "promise": 1,
      "bills": [
        "aviation-safety-act",
        "no-shutdowns-act"
      ],
      "amendments": [],
      "provisions": [
        "aviation-safety-act:airport-close-call-public-count-and-threshold-response",
        "no-shutdowns-act:shutdown-continuity-air-controller-pay"
      ],
      "minor": false,
      "landmark": true,
      "icon": "plane",
      "aliases": [
        "Airport passenger terminal and crew room",
        "Airport terminal",
        "Airport control tower"
      ],
      "tagline": "Safer skies"
    },
    {
      "id": "place-48",
      "number": 48,
      "name": "Private-jet hangar",
      "shortName": "Private-jet hangar",
      "kind": "hangar",
      "region": "Airport",
      "rect": [
        900,
        2490,
        1110,
        2640
      ],
      "promise": 1,
      "bills": [
        "make-private-jets-pay-act"
      ],
      "amendments": [],
      "provisions": [
        "make-private-jets-pay-act:private-jet-airspace-use-charge",
        "make-private-jets-pay-act:airport-peak-congestion-differential",
        "make-private-jets-pay-act:private-aircraft-business-deduction-restriction"
      ],
      "minor": false,
      "landmark": false,
      "icon": "plane",
      "tagline": "Private jets pay up"
    },
    {
      "id": "place-49",
      "number": 49,
      "name": "Border crossing",
      "shortName": "Border crossing",
      "kind": "border",
      "region": "Rural outskirts",
      "rect": [
        420,
        1340,
        730,
        1500
      ],
      "promise": 2,
      "bills": [
        "cleanindustry",
        "ports-of-entry-act"
      ],
      "amendments": [],
      "provisions": [
        "ports-of-entry-act:vehicle-screening-officer-reviewed-border-scans",
        "cleanindustry:industrial-import-carbon-adjustment"
      ],
      "minor": false,
      "landmark": true,
      "icon": "shield-check",
      "aliases": [
        "Border bridge and freight inspection depot"
      ],
      "tagline": "Fentanyl smuggling crackdown"
    },
    {
      "id": "place-50",
      "number": 50,
      "name": "Port",
      "shortName": "Port",
      "kind": "harbor",
      "region": "Industry and waterfront",
      "rect": [
        3680,
        2180,
        3900,
        2380
      ],
      "promise": 3,
      "bills": [
        "publiclands",
        "tariff-authority-act"
      ],
      "amendments": [],
      "provisions": [
        "tariff-authority-act:food-farm-input-presidential-tariff-vote",
        "publiclands:small-fishing-vessel-monitoring-costs-and-catch-limit-exceptions",
        "tariff-authority-act:coastwise-foreign-built-us-flag-ships"
      ],
      "minor": false,
      "landmark": true,
      "icon": "ship",
      "tagline": "Tariff power returns to Congress",
      "aliases": [
        "Harbor and fishing dock",
        "Harbor & fishing dock"
      ]
    },
    {
      "id": "place-51",
      "number": 51,
      "name": "Steel mill",
      "shortName": "Steel mill",
      "kind": "refinery",
      "region": "Industry and waterfront",
      "rect": [
        3480,
        2670,
        3810,
        2940
      ],
      "promise": 2,
      "bills": [
        "cleanindustry",
        "cleanwater"
      ],
      "amendments": [],
      "provisions": [
        "cleanindustry:domestic-industrial-intensity-credits",
        "cleanwater:real-time-industrial-fenceline-monitoring"
      ],
      "minor": false,
      "landmark": false,
      "icon": "factory",
      "aliases": [
        "Steel mill and refinery fence line",
        "Steel mill & refinery"
      ],
      "tagline": "Less pollution"
    },
    {
      "id": "place-52",
      "number": 52,
      "name": "Humanitarian relief warehouse",
      "shortName": "Humanitarian relief warehouse",
      "kind": "warehouse",
      "region": "Industry and waterfront",
      "rect": [
        3500,
        2150,
        3640,
        2250
      ],
      "promise": 2,
      "bills": [
        "american-influence-act"
      ],
      "amendments": [],
      "provisions": [
        "american-influence-act:independent-humanitarian-agency-permanent-need-based-funding"
      ],
      "minor": false,
      "landmark": false,
      "icon": "warehouse",
      "tagline": "Aid restoration to save lives",
      "aliases": [
        "Humanitarian relief cargo warehouse",
        "Relief warehouse"
      ]
    },
    {
      "id": "place-53",
      "number": 53,
      "name": "Farm",
      "shortName": "Farm",
      "kind": "farm",
      "region": "Rural outskirts",
      "rect": [
        1050,
        1030,
        1320,
        1200
      ],
      "promise": 2,
      "bills": [
        "farm-to-fork-food-safety-act",
        "foodcompetition",
        "fresh-food-act",
        "water-shortage-act",
        "work-visa-act"
      ],
      "amendments": [],
      "provisions": [
        "fresh-food-act:produce-planting-base-acre-payment-protection",
        "farm-to-fork-food-safety-act:large-farm-unannounced-food-safety-inspections",
        "foodcompetition:livestock-grower-speech-cooperation-retaliation",
        "water-shortage-act:verified-water-savings-rights-protection",
        "work-visa-act:year-round-agricultural-work-visas"
      ],
      "minor": false,
      "landmark": true,
      "icon": "wheat",
      "aliases": [
        "Farm, dairy, and irrigation fields",
        "Farm & dairy"
      ],
      "tagline": "Support small farmers"
    },
    {
      "id": "place-54",
      "number": 54,
      "name": "Oil well",
      "shortName": "Oil well",
      "kind": "oil",
      "region": "Rural outskirts",
      "rect": [
        330,
        1760,
        620,
        1990
      ],
      "promise": 2,
      "bills": [
        "energyfairmarket"
      ],
      "amendments": [],
      "provisions": [
        "energyfairmarket:full-cost-well-bonding-trailing-liability",
        "energyfairmarket:oil-gas-production-fee-orphan-well-cleanup"
      ],
      "minor": false,
      "landmark": false,
      "icon": "flame",
      "aliases": [
        "Oil well and abandoned-well cleanup site",
        "Oil-well cleanup"
      ],
      "tagline": "End abandonment"
    },
    {
      "id": "place-55",
      "number": 55,
      "name": "Water treatment plant and reservoir",
      "shortName": "Waterworks & reservoir",
      "kind": "water",
      "region": "Rural outskirts",
      "rect": [
        1960,
        250,
        2190,
        420
      ],
      "promise": 2,
      "bills": [
        "cleanwater",
        "cyber-defense-act",
        "water-shortage-act"
      ],
      "amendments": [],
      "provisions": [
        "cleanwater:lead-service-line-replacement",
        "cyber-defense-act:water-system-minimum-cyber-controls",
        "water-shortage-act:shortage-water-consumption-charge-voluntary-savings-purchases"
      ],
      "minor": false,
      "landmark": true,
      "icon": "droplets",
      "tagline": "No lead pipes"
    },
    {
      "id": "place-56",
      "number": 56,
      "name": "Floodplain neighborhood",
      "shortName": "Barrier-island homes",
      "kind": "island",
      "region": "Barrier island",
      "rect": [
        4310,
        1840,
        4500,
        2000
      ],
      "promise": 3,
      "bills": [
        "floods-and-fires-act"
      ],
      "amendments": [],
      "provisions": [
        "floods-and-fires-act:voluntary-primary-home-least-cost-disaster-buyout"
      ],
      "minor": false,
      "landmark": true,
      "icon": "house",
      "tagline": "Buyouts before disaster"
    },
    {
      "id": "place-57",
      "number": 57,
      "name": "Public land",
      "shortName": "Public land",
      "kind": "forest",
      "region": "Public lands",
      "rect": [
        120,
        140,
        300,
        300
      ],
      "promise": 2,
      "bills": [
        "publiclands",
        "species"
      ],
      "amendments": [],
      "provisions": [
        "species:habitat-destruction-harm-statutory-definition",
        "publiclands:public-land-corner-crossing"
      ],
      "minor": false,
      "landmark": true,
      "icon": "trees",
      "tagline": "Protected",
      "aliases": [
        "Public-land trailhead and wildlife refuge",
        "Public-land trail"
      ]
    },
    {
      "id": "place-58",
      "number": 58,
      "name": "Wildlife crossing",
      "shortName": "Wildlife crossing",
      "kind": "crossing",
      "region": "Rural outskirts",
      "rect": [
        500,
        925,
        660,
        1050
      ],
      "promise": 2,
      "bills": [
        "species"
      ],
      "amendments": [],
      "provisions": [
        "species:permanent-collision-prioritized-wildlife-crossings"
      ],
      "minor": false,
      "landmark": false,
      "icon": "rabbit",
      "tagline": "Safer roads"
    },
    {
      "id": "place-59",
      "number": 59,
      "name": "Fire station",
      "shortName": "Fire station",
      "kind": "fire",
      "region": "Eastside neighborhoods",
      "rect": [
        3500,
        1960,
        3640,
        2080
      ],
      "promise": 3,
      "bills": [
        "lessons-learned-act"
      ],
      "amendments": [],
      "provisions": [
        "lessons-learned-act:disaster-after-action-reports"
      ],
      "minor": false,
      "landmark": false,
      "icon": "flame",
      "aliases": [
        "Fire station and emergency operations center"
      ],
      "tagline": "Safety culture"
    },
    {
      "id": "place-60",
      "number": 60,
      "name": "Gun show",
      "shortName": "Gun show",
      "kind": "fairgrounds",
      "region": "Rural outskirts",
      "rect": [
        1040,
        2210,
        1250,
        2350
      ],
      "promise": 2,
      "bills": [
        "communityviolence",
        "firearmcommerce"
      ],
      "amendments": [],
      "provisions": [
        "firearmcommerce:private-firearm-transfer-background-check",
        "firearmcommerce:handgun-acquisition-permit-and-wait",
        "communityviolence:dealer-firearm-storage-device-duty"
      ],
      "minor": false,
      "landmark": false,
      "icon": "crosshair",
      "tagline": "Universal background checks",
      "aliases": [
        "Gun shop and fairgrounds gun show",
        "Gun shop & fairgrounds"
      ]
    },
    {
      "id": "place-61",
      "number": 61,
      "name": "Town square",
      "shortName": "Town square",
      "kind": "plaza",
      "region": "Downtown",
      "rect": [
        2670,
        1080,
        2760,
        1180
      ],
      "promise": 3,
      "bills": [
        "emergency",
        "rights"
      ],
      "amendments": [],
      "provisions": [
        "rights:right-to-record-officers",
        "emergency:domestic-rebellion-deployment-threshold"
      ],
      "minor": false,
      "landmark": false,
      "icon": "megaphone",
      "aliases": [
        "Town square and protest",
        "Town square and protest site"
      ],
      "tagline": "Right to record"
    },
    {
      "id": "place-62",
      "number": 62,
      "name": "Polling place",
      "shortName": "Polling place",
      "kind": "gym",
      "region": "Westside neighborhoods",
      "rect": [
        2460,
        2150,
        2580,
        2240
      ],
      "promise": 3,
      "bills": [
        "count-the-votes-act",
        "fairrepresentation"
      ],
      "amendments": [
        "right-to-vote-amendment"
      ],
      "provisions": [
        "right-to-vote-amendment:constitutional-right-to-vote-and-count",
        "count-the-votes-act:human-readable-paper-vote-record",
        "fairrepresentation:proportional-house-election-districts"
      ],
      "minor": true,
      "landmark": false,
      "parent": "place-80",
      "icon": "vote",
      "tagline": "A right to vote",
      "aliases": [
        "High school gym polling place"
      ]
    },
    {
      "id": "place-63",
      "number": 63,
      "name": "Election volunteer desk",
      "shortName": "Election volunteer desk",
      "kind": "office",
      "region": "Downtown",
      "rect": [
        3230,
        1280,
        3370,
        1410
      ],
      "promise": 3,
      "bills": [
        "count-the-votes-act",
        "fairrepresentation",
        "johnlewis"
      ],
      "amendments": [],
      "provisions": [
        "count-the-votes-act:federal-election-risk-limiting-audits",
        "fairrepresentation:between-census-redistricting-ban",
        "johnlewis:federal-agent-election-site-presence"
      ],
      "minor": false,
      "landmark": false,
      "icon": "vote",
      "aliases": [
        "Elections office, ballot-counting room, and drop box",
        "Elections office"
      ],
      "tagline": "Trustworthy elections"
    },
    {
      "id": "place-64",
      "number": 64,
      "name": "DMV",
      "shortName": "DMV",
      "kind": "dmv",
      "region": "Eastside neighborhoods",
      "rect": [
        3480,
        1320,
        3650,
        1420
      ],
      "promise": 1,
      "bills": [
        "free-photo-id-for-voting-and-everyday-life-act"
      ],
      "amendments": [],
      "provisions": [
        "free-photo-id-for-voting-and-everyday-life-act:free-photo-id-documents-and-ballot-alternative"
      ],
      "minor": false,
      "landmark": false,
      "icon": "id-card",
      "aliases": [
        "DMV / photo ID office",
        "DMV ID Desk"
      ],
      "tagline": "Free photo IDs"
    },
    {
      "id": "place-65",
      "number": 65,
      "name": "Congressional district office",
      "shortName": "Congressional office",
      "kind": "office",
      "region": "Downtown",
      "rect": [
        3130,
        1000,
        3230,
        1120
      ],
      "promise": 3,
      "bills": [
        "capable-government-act",
        "congressional",
        "houserestoration"
      ],
      "amendments": [
        "congressterms"
      ],
      "provisions": [
        "congressterms:congress-total-service-term-limit",
        "congressional:congress-pay-middle-class-earnings",
        "congressional:legislative-prediction-market-ban",
        "houserestoration:house-population-apportionment-size",
        "capable-government-act:congress-technology-assessment-capacity",
        "cloture:senate-majority-final-vote"
      ],
      "rules": [
        "cloture"
      ],
      "minor": false,
      "landmark": true,
      "icon": "landmark",
      "tagline": "Term limits"
    },
    {
      "id": "place-66",
      "number": 66,
      "name": "Congressional campaign office",
      "shortName": "Congressional campaign office",
      "kind": "office",
      "region": "Downtown",
      "rect": [
        2390,
        740,
        2550,
        820
      ],
      "promise": 3,
      "bills": [
        "candidate"
      ],
      "amendments": [
        "moneyinelections"
      ],
      "provisions": [
        "moneyinelections:constitutional-election-spending-authority",
        "candidate:campaign-self-dealing-and-brand-revenue"
      ],
      "minor": false,
      "landmark": false,
      "icon": "megaphone",
      "aliases": [
        "Federal campaign office and merchandise stand",
        "Campaign office"
      ],
      "tagline": "Spending limits"
    },
    {
      "id": "place-67",
      "number": 67,
      "name": "Federal courthouse",
      "shortName": "Federal courthouse",
      "kind": "court",
      "region": "Downtown",
      "rect": [
        2820,
        1000,
        3010,
        1130
      ],
      "promise": 3,
      "bills": [
        "college",
        "judiciary"
      ],
      "amendments": [
        "president-for-the-people-amendment",
        "scotusterms"
      ],
      "provisions": [
        "judiciary:judge-gifts-from-case-participants",
        "college:private-student-loan-bankruptcy",
        "scotusterms:supreme-court-active-service-terms",
        "president-for-the-people-amendment:former-president-criminal-accountability",
        "president-for-the-people-amendment:presidential-self-pardon-ban"
      ],
      "minor": false,
      "landmark": true,
      "icon": "gavel",
      "tagline": "Judicial ethics enforcement"
    },
    {
      "id": "place-68",
      "number": 68,
      "name": "Federal courthouse records office",
      "shortName": "Federal courthouse records office",
      "kind": "court",
      "region": "Downtown",
      "rect": [
        2820,
        1140,
        3010,
        1220
      ],
      "promise": 3,
      "bills": [
        "cannabis-regulation-act",
        "clemency",
        "judiciary"
      ],
      "amendments": [],
      "provisions": [
        "clemency:public-clemency-review-trail-and-victim-notice",
        "judiciary:free-federal-court-records",
        "cannabis-regulation-act:automatic-federal-marijuana-conviction-clearance"
      ],
      "minor": true,
      "landmark": false,
      "icon": "book-open",
      "tagline": "Pardon transparency",
      "aliases": [
        "Federal courthouse public-records and victim-services desk",
        "Court records"
      ]
    },
    {
      "id": "place-69",
      "number": 69,
      "name": "Federal prison",
      "shortName": "Federal prison",
      "kind": "prison",
      "region": "Industry and waterfront",
      "rect": [
        1500,
        2470,
        1790,
        2740
      ],
      "promise": 3,
      "bills": [
        "rights",
        "sentencing-and-prisons-act"
      ],
      "amendments": [
        "right-to-vote-amendment"
      ],
      "provisions": [
        "rights:custodial-serious-health-needs-care",
        "sentencing-and-prisons-act:federal-drug-sentencing-and-cocaine-parity",
        "sentencing-and-prisons-act:permanent-prison-inspection-funding",
        "right-to-vote-amendment:voting-rights-after-felony-release"
      ],
      "minor": false,
      "landmark": true,
      "icon": "lock-keyhole",
      "aliases": [
        "Federal prison and release gate"
      ],
      "tagline": "Medical care behind bars"
    },
    {
      "id": "place-70",
      "number": 70,
      "name": "Police station",
      "shortName": "Police station",
      "kind": "police",
      "region": "Eastside neighborhoods",
      "rect": [
        3070,
        1470,
        3220,
        1590
      ],
      "promise": 3,
      "bills": [
        "data",
        "investigators",
        "rights"
      ],
      "amendments": [],
      "provisions": [
        "rights:qualified-immunity-abolition",
        "rights:notice-before-consent-search",
        "data:warrant-for-commercial-sensitive-personal-data",
        "investigators:state-access-federal-force-incident-evidence"
      ],
      "minor": false,
      "landmark": false,
      "icon": "shield-check",
      "aliases": [
        "Police station and state investigators’ evidence room"
      ],
      "tagline": "End qualified immunity"
    },
    {
      "id": "place-71",
      "number": 71,
      "name": "Immigration courthouse",
      "shortName": "Immigration courthouse",
      "kind": "court",
      "region": "Downtown",
      "rect": [
        3100,
        1150,
        3240,
        1220
      ],
      "promise": 2,
      "bills": [
        "immigration"
      ],
      "amendments": [],
      "provisions": [
        "immigration:appointed-immigration-counsel-and-independent-judge",
        "immigration:immigration-interpreters-and-translated-deadlines"
      ],
      "minor": false,
      "landmark": false,
      "icon": "gavel",
      "aliases": [
        "Immigration court and legal-aid office",
        "Immigration court"
      ],
      "tagline": "A fair process"
    },
    {
      "id": "place-72",
      "number": 72,
      "name": "Benefits office",
      "shortName": "Benefits office",
      "kind": "office",
      "region": "Eastside neighborhoods",
      "rect": [
        3300,
        1750,
        3430,
        1870
      ],
      "promise": 3,
      "bills": [
        "government-technology-act",
        "peaa"
      ],
      "amendments": [],
      "provisions": [
        "peaa:benefit-renewal-from-available-records",
        "government-technology-act:shared-records-benefit-decrease-and-recovery-protection"
      ],
      "minor": false,
      "landmark": false,
      "icon": "hand-coins",
      "tagline": "Less paperwork"
    },
    {
      "id": "place-73",
      "number": 73,
      "name": "Federal agency service counter",
      "shortName": "Federal service counter",
      "kind": "office",
      "region": "Downtown",
      "rect": [
        2800,
        1310,
        2930,
        1430
      ],
      "promise": 3,
      "bills": [
        "accountable",
        "simplification",
        "vacancies"
      ],
      "amendments": [],
      "provisions": [
        "accountable:human-authored-adverse-agency-decisions",
        "accountable:agency-case-delay-answer",
        "simplification:public-process-burden-measures",
        "vacancies:good-faith-benefit-protection-unauthorized-official"
      ],
      "minor": false,
      "landmark": false,
      "icon": "handshake",
      "tagline": "Humans, not AI, decide"
    },
    {
      "id": "place-74",
      "number": 74,
      "name": "Federal agency",
      "shortName": "Federal agency",
      "kind": "office",
      "region": "Downtown",
      "rect": [
        2950,
        1310,
        3020,
        1430
      ],
      "promise": 3,
      "bills": [
        "capable-government-act",
        "executive",
        "investigators",
        "lessons-learned-act",
        "vacancies"
      ],
      "amendments": [],
      "provisions": [
        "executive:directly-conflicting-executive-stock-holdings",
        "executive:executive-prediction-market-ban",
        "capable-government-act:federal-hiring-political-loyalty-inquiry-ban",
        "investigators:inspector-general-removal-effective-reasons",
        "lessons-learned-act:agency-response-disaster-recommendations",
        "vacancies:expired-acting-official-adverse-decisions"
      ],
      "minor": false,
      "landmark": false,
      "icon": "landmark",
      "aliases": [
        "Federal agency offices and inspector general",
        "Federal agency offices"
      ],
      "tagline": "Restore trust"
    },
    {
      "id": "place-75",
      "number": 75,
      "name": "Government data center",
      "shortName": "Government data center",
      "kind": "datacenter",
      "region": "Rural outskirts",
      "rect": [
        1550,
        420,
        1740,
        630
      ],
      "promise": 3,
      "bills": [
        "government-technology-act"
      ],
      "amendments": [],
      "provisions": [
        "government-technology-act:permanent-government-technology-modernization-fund",
        "government-technology-act:automated-agency-decision-method-disclosure"
      ],
      "minor": false,
      "landmark": false,
      "icon": "server",
      "tagline": "Capable and transparent"
    },
    {
      "id": "place-76",
      "number": 76,
      "name": "Lobbying firm",
      "shortName": "Lobbying firm",
      "kind": "office",
      "region": "Downtown",
      "rect": [
        3260,
        1000,
        3370,
        1120
      ],
      "promise": 3,
      "bills": [
        "congressional",
        "executive"
      ],
      "amendments": [],
      "provisions": [
        "executive:executive-post-service-compensation-restriction",
        "congressional:congressional-post-service-compensation-restriction"
      ],
      "minor": false,
      "landmark": false,
      "icon": "handshake",
      "tagline": "End the revolving door"
    },
    {
      "id": "place-77",
      "number": 77,
      "name": "Community recreation center",
      "shortName": "Community recreation center",
      "kind": "community",
      "region": "Westside neighborhoods",
      "rect": [
        2720,
        2120,
        2900,
        2280
      ],
      "promise": 1,
      "bills": [
        "communityviolence",
        "facilities-access-act",
        "spending"
      ],
      "amendments": [],
      "provisions": [
        "communityviolence:permanent-community-violence-intervention-funding",
        "facilities-access-act:public-private-lockable-restroom-duty",
        "spending:individual-grant-cancellation-reasons"
      ],
      "minor": false,
      "landmark": false,
      "icon": "users-round",
      "aliases": [
        "Community recreation and outreach center",
        "Community center"
      ],
      "tagline": "Funding for violence prevention"
    },
    {
      "id": "place-78",
      "number": 78,
      "name": "State flags",
      "shortName": "State flags",
      "kind": "flags",
      "region": "Downtown",
      "rect": [
        2666,
        1187,
        2760,
        1232
      ],
      "promise": 3,
      "bills": [
        "douglass",
        "puertorico"
      ],
      "amendments": [],
      "provisions": [
        "douglass:dc-statehood-and-voting-representation",
        "puertorico:puerto-rico-status-choice"
      ],
      "minor": false,
      "landmark": false,
      "icon": "landmark",
      "tagline": "DC & Puerto Rico statehood",
      "aliases": [
        "Library’s citizenship and statehood exhibit",
        "Library"
      ]
    },
    {
      "id": "place-79",
      "number": 79,
      "name": "Military base",
      "shortName": "Military base",
      "kind": "military",
      "region": "Industry and waterfront",
      "rect": [
        1880,
        2780,
        2160,
        3070
      ],
      "promise": 3,
      "bills": [
        "emergency",
        "human-decision-in-warfare-act",
        "military",
        "pentagon-accountability-act"
      ],
      "amendments": [],
      "provisions": [
        "emergency:foreign-hostilities-definition-and-clock",
        "military:shared-military-veterans-health-record",
        "human-decision-in-warfare-act:human-approval-weapon-target",
        "pentagon-accountability-act:public-military-money-trail",
        "pentagon-accountability-act:priced-military-spare-parts-design-access"
      ],
      "minor": false,
      "landmark": true,
      "icon": "shield-check",
      "aliases": [
        "Military base and command room"
      ],
      "tagline": "Congress declares war"
    },
    {
      "id": "place-80",
      "number": 80,
      "name": "High school classrooms",
      "shortName": "High school classrooms",
      "kind": "school",
      "region": "Westside neighborhoods",
      "rect": [
        2320,
        2025,
        2580,
        2120
      ],
      "promise": 3,
      "bills": [
        "childhood-independence-act"
      ],
      "amendments": [],
      "provisions": [
        "childhood-independence-act:school-phone-storage-grants"
      ],
      "minor": false,
      "landmark": true,
      "icon": "school",
      "aliases": [
        "High school classrooms and college counseling office"
      ],
      "tagline": "Phone-free"
    },
    {
      "id": "place-81",
      "number": 81,
      "name": "Utilities headquarters",
      "shortName": "Utilities headquarters",
      "kind": "office",
      "region": "Industry and waterfront",
      "rect": [
        3100,
        2455,
        3300,
        2535
      ],
      "promise": 1,
      "bills": [
        "cleanelectricity",
        "grid"
      ],
      "amendments": [],
      "provisions": [
        "cleanelectricity:utility-political-costs-and-fuel-risk-sharing",
        "cleanelectricity:rising-utility-clean-energy-share",
        "grid:energy-only-grid-interconnection"
      ],
      "minor": false,
      "landmark": false,
      "icon": "plug-zap",
      "aliases": [
        "Utility company"
      ],
      "tagline": "Your bill stops paying monopoly lobbyists"
    }
  ],
  "totals": {
    "bills": 100,
    "amendments": 5,
    "rules": 1,
    "provisions": 230
  },
  "names": {
    "accountable": "The Accountable Government Act",
    "ai-safety-act": "The AI Safety Act",
    "american-influence-act": "The American Influence Act",
    "aviation-safety-act": "The Aviation Safety Act",
    "benefits": "The Medicare Covers Teeth, Eyes, and Ears Act",
    "candidate": "The Candidate Integrity Act",
    "cannabis-regulation-act": "The Cannabis Regulation Act",
    "capable-government-act": "The Capable Government Act",
    "cloture": "The Majority Rule Resolution",
    "childcare": "The Child Care and Pre-K Act",
    "childhood-independence-act": "The Childhood Independence Act",
    "clean-transportation-act": "The Clean Transportation Act",
    "cleanelectricity": "The Clean, Honest Utilities Act",
    "cleanenergyspeed": "The Clean Energy Speed Act",
    "cleanindustry": "The Clean Industry Act",
    "cleanwater": "The Safe Water and Air Act",
    "clemency": "The Pardon Transparency Act",
    "college": "The College Price Before Signing Day Act",
    "communityviolence": "The Community Violence Reduction Act",
    "competition-act": "The Competition Act",
    "comprehensive-birth-control-pregnancy-and-abortion-care-act": "The Comprehensive Birth Control, Pregnancy and Abortion Care Act",
    "conduct": "The Medical Care PAID Act",
    "congressional": "The Congressional Integrity Act",
    "congressterms": "The Congressional Terms Amendment",
    "consumer": "The Honest Price Act",
    "corporate-tax-fairness-act": "The Corporate Tax Fairness Act",
    "count-the-votes-act": "The Count the Votes Act",
    "cyber-defense-act": "The Cyber Defense Act",
    "data": "The Data Warrant Act",
    "douglass": "The Douglass Commonwealth Admission Act",
    "dream-act": "The Dream Act",
    "drugs": "The Lowest Drug Price Wins Act",
    "emergency": "The Emergency and War Powers Act",
    "emergencycare": "The Ending Surprise Ambulance Bills and Fake ERs Act",
    "energyfairmarket": "The Fair Energy Market Act",
    "equality-act": "The Equality Act",
    "executive": "The Executive Integrity Act",
    "facilities-access-act": "The Facilities Access Act",
    "fairrepresentation": "The Fair Representation Act",
    "farm-to-fork-food-safety-act": "The Farm to Fork Food Safety Act",
    "fast-trains-act": "The Fast Trains Act",
    "federalism": "The State Budget Relief Act",
    "firearmcommerce": "The Gun Trafficking Act",
    "floods-and-fires-act": "The Floods and Fires Act",
    "foodcompetition": "The Farmer Freedom and Lower Cost Groceries Act",
    "free-photo-id-for-voting-and-everyday-life-act": "The Free Photo ID for Voting and Everyday Life Act",
    "fresh-food-act": "The Fresh Food Act",
    "government-technology-act": "The Government Technology Act",
    "grid": "The American Grid Act",
    "hospitals": "The Keeping Hospitals Open Act",
    "houserestoration": "The People's House Act",
    "housing-act": "The Housing Act",
    "human-decision-in-warfare-act": "The Human Decision in Warfare Act",
    "immigration": "The Day in Court Act",
    "improvisedweapons": "The Drones and Explosives Act",
    "individual-tax-fairness-act": "The Individual Tax Fairness Act",
    "injury": "The Patient Safety and Compensation Act",
    "integration": "The One Medicare Act",
    "investigators": "The Independent Investigators Act",
    "johnlewis": "The John R. Lewis Voting Rights Act",
    "judiciary": "The Judiciary Integrity Act",
    "lessons-learned-act": "The Lessons Learned Act",
    "longtermcare": "The Long-Term Care Act",
    "make-private-jets-pay-act": "The Make Private Jets Pay Act",
    "maternal": "The Medical Treatment During Pregnancy Act",
    "mental-health-and-addiction-act": "The Mental Health and Addiction Act",
    "military": "The Veterans and Military Care Act",
    "minimum-wage-act": "The Minimum Wage Act",
    "moneyinelections": "The Money in Elections Amendment",
    "no-shutdowns-act": "The No Shutdowns Act",
    "on-time-payment-act": "The On-Time Payment Act",
    "ondemandwork": "The On-Call Pay Act",
    "paid-family-and-medical-leave-act": "The Paid Family and Medical Leave Act",
    "peaa": "The Keep Your Benefits Act",
    "pentagon-accountability-act": "The Pentagon Accountability Act",
    "peoples-banking-act": "The People's Banking Act",
    "permitting-act": "The Permitting Act",
    "plans": "The Public Option Act",
    "platform-competition-act": "The Platform Competition Act",
    "ports-of-entry-act": "The Ports of Entry Act",
    "president-for-the-people-amendment": "The President For the People Amendment",
    "privacy": "The Personal Privacy Act",
    "prosperity": "The People's Prosperity Act",
    "publichealth": "The Public Health Guarantee Act",
    "publiclands": "The Public Land Stays Public Act",
    "puertorico": "The Puerto Rico Status Act",
    "regulatorytargeting": "The Workplace Safety and Inspection Act",
    "research-independence-act": "The Research Independence Act",
    "responsiblecontracting": "The Real Employer Act",
    "right-to-vote-amendment": "The Right to Vote Amendment",
    "rights": "The Enforceable Rights Act",
    "scotusterms": "The Supreme Court Terms Amendment",
    "sentencing-and-prisons-act": "The Sentencing and Prisons Act",
    "simplification": "The Government Simplification Act",
    "social-security-guarantee-act": "The Social Security Guarantee Act",
    "species": "The Wildlife Habitat Act",
    "spending": "The Spending Is Law Act",
    "sports-betting-act": "The Sports Betting Act",
    "tariff-authority-act": "The Tariff Authority Act",
    "tribal": "The Tribal Health Act",
    "vacancies": "The Confirmed Officials Act",
    "wall-street-rules-act": "The Wall Street Rules Act",
    "water-shortage-act": "The Water Shortage Act",
    "work-visa-act": "The Work Visa Act",
    "workermobility": "The Right to Quit Act",
    "workplace-organizing-act": "The Workplace Organizing Act"
  }
};
