# NAV-03 — Staging/Production URL reconciliation (2027-01-01)

Read-only inventory: Staging 16 Journeys/27 Steps; Production 21 Journeys/39 Steps. All 27 shared lesson UUIDs and ownership/activation states agree. 15 shared records have differing stored orderNumber; 12 records only exist in Production and are inactive. No Staging-only records. The alias is pinned to UUID and per-Journey ordinal, not mutable global display order. No changes to databases, activation, titles, or progress. The candidate on this branch is for a future Production promotion after Staging acceptance; do not deploy this inventory to Staging without reconciling its missing records. Unknown UUIDs retain their original paths. Future aliases must be appended with stable IDs.

| Journey | Step | Staging stored number | Production stored number | Proposed alias | Status |
|---|---|---:|---:|---|---|
| 1 | Say Hello in Yorùbá | 1 | 1 | `/yoruba/j1/step1` | SHARED |
| 1 | Show You Care | 2 | 2 | `/yoruba/j1/step2` | SHARED |
| 1 | Introductions | 3 | 3 | `/yoruba/j1/step3` | SHARED |
| 1 | Get to Know You | 4 | 4 | `/yoruba/j1/step4` | SHARED |
| 1 | Learn about Origins | 5 | 5 | `/yoruba/j1/step5` | SHARED |
| 1 | Talk About Age | 6 | 6 | `/yoruba/j1/step6` | SHARED |
| 1 | Show Respect | 7 | 7 | `/yoruba/j1/step7` | SHARED |
| 1 | Say Goodbye | 8 | 8 | `/yoruba/j1/step8` | SHARED |
| 1 | Alphabet & Pronunciation | 9 | 9 | `/yoruba/j1/step9` | SHARED |
| 1 | Cultural etiquette | 10 | 10 | `/yoruba/j1/step10` | SHARED |
| 1 | Emotions & Opinions | 11 | 11 | `/yoruba/j1/step11` | SHARED |
| 1 | Practical Review & Immersion | 12 | 12 | `/yoruba/j1/step12` | SHARED |
| 2 | Count from 1 to 10 | 1 | 13 | `/yoruba/j2/step1` | SHARED |
| 2 | Days of the week | — | 14 | `/yoruba/j2/step2` | PRODUCTION_ONLY |
| 2 | Months and seasons | — | 15 | `/yoruba/j2/step3` | PRODUCTION_ONLY |
| 2 | Telling time | — | 16 | `/yoruba/j2/step4` | PRODUCTION_ONLY |
| 2 | Your daily routine | — | 17 | `/yoruba/j2/step5` | PRODUCTION_ONLY |
| 2 | Schedules | — | 18 | `/yoruba/j2/step6` | PRODUCTION_ONLY |
| 2 | Expressing frequency | — | 19 | `/yoruba/j2/step7` | PRODUCTION_ONLY |
| 2 | Time expressions | — | 20 | `/yoruba/j2/step8` | PRODUCTION_ONLY |
| 3 | Basic Colours | 1 | 24 | `/yoruba/j3/step1` | SHARED |
| 4 | Family members | 1 | 34 | `/yoruba/j4/step1` | SHARED |
| 5 | Greeting elders properly | 1 | 43 | `/yoruba/j5/step1` | SHARED |
| 6 | Expressing happiness | 1 | 53 | `/yoruba/j6/step1` | SHARED |
| 7 | Naming Common Foods | 1 | 64 | `/yoruba/j7/step1` | SHARED |
| 8 | Traditional vs. Modern Clothing | 1 | 74 | `/yoruba/j8/step1` | SHARED |
| 9 | Rooms and Furniture | 1 | 84 | `/yoruba/j9/step1` | SHARED |
| 10 | Naming Body Parts | 1 | 94 | `/yoruba/j10/step1` | SHARED |
| 11 | Overview of Yorùbá Festivals | 1 | 104 | `/yoruba/j11/step1` | SHARED |
| 12 | Asking for and Giving Directions | 1 | 114 | `/yoruba/j12/step1` | SHARED |
| 13 | Modes of Transport | 1 | 124 | `/yoruba/j13/step1` | SHARED |
| 14 | Weather Expressions | 1 | 134 | `/yoruba/j14/step1` | SHARED |
| 15 | Professions and careers | 1 | 144 | `/yoruba/j15/step1` | SHARED |
| 16 | Saying Sorry | 1 | 154 | `/yoruba/j16/step1` | SHARED |
| 17 | Common Yorùbá Proverbs | — | 164 | `/yoruba/j17/step1` | PRODUCTION_ONLY |
| 18 | Naming Instruments | — | 175 | `/yoruba/j18/step1` | PRODUCTION_ONLY |
| 19 | Introduction to Yoruba Festivals | — | 186 | `/yoruba/j19/step1` | PRODUCTION_ONLY |
| 20 | Talking About Phones and Devices | — | 196 | `/yoruba/j20/step1` | PRODUCTION_ONLY |
| 21 | Talking About Local News | — | 206 | `/yoruba/j21/step1` | PRODUCTION_ONLY |

Two title differences (Journey 1 Step 1 and Journey 11) are preserved; no renames. Stored orderNumber and original UUID paths intentionally remain unchanged. The Production candidate normalizes URL aliases only, not persisted order numbers or existing on-screen labels. Any future renumbering of persisted orderNumber is a separate guarded curriculum change.
