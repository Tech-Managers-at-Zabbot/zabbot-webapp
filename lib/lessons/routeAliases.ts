/**
 * Stable, reviewed URL identifiers; not mutable curriculum display order.
 * The Staging and Production inventories were reconciled on 2027-01-01. Append new entries; never
 * reassign an existing public alias. Unknown UUIDs retain their original route.
 * This is routing metadata only: no activation or entitlement information.
 */
export type JourneyAlias = {
  language: string;
  journey: number;
  courseId: string;
  steps: readonly {step: number; lessonId: string}[];
};
export const journeyAliases: readonly JourneyAlias[] = [
  {
    "language": "yoruba",
    "journey": 1,
    "courseId": "1a64676a-f16e-4054-9d61-bef443f32339",
    "steps": [
      {
        "step": 1,
        "lessonId": "2dfcd37e-364e-4490-a8ef-7e3b18caa6c6"
      },
      {
        "step": 2,
        "lessonId": "8846952a-c81c-48d0-8ed9-3e73dc0f8268"
      },
      {
        "step": 3,
        "lessonId": "21c7831c-49b6-460e-a36a-f9b38005ac5d"
      },
      {
        "step": 4,
        "lessonId": "ae0c2832-3052-4b1a-9735-24d384dbf52f"
      },
      {
        "step": 5,
        "lessonId": "47b36ea5-a032-4002-bd89-cf0779943bb7"
      },
      {
        "step": 6,
        "lessonId": "45214cab-bfaa-4d5d-9d96-dbd5ed1511ab"
      },
      {
        "step": 7,
        "lessonId": "39ac08b7-9311-422c-8077-315b0440b708"
      },
      {
        "step": 8,
        "lessonId": "c6d590be-13e2-4b21-b1a9-797d9f3967d3"
      },
      {
        "step": 9,
        "lessonId": "be5d57e3-2583-471d-ba24-28afd9546d29"
      },
      {
        "step": 10,
        "lessonId": "51b5324a-f386-4c82-a517-c9138cf309c8"
      },
      {
        "step": 11,
        "lessonId": "9186fc6d-5608-40f9-beae-e5466aa4c366"
      },
      {
        "step": 12,
        "lessonId": "c1d22ea2-f83a-4736-ab31-c0ee8339e667"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 2,
    "courseId": "fcc97bf0-4d6c-4f83-9c5f-9b0275cb9859",
    "steps": [
      {
        "step": 1,
        "lessonId": "6b970848-204d-4c6a-a982-c288757395c5"
      },
      {
        "step": 2,
        "lessonId": "bd630fa0-886a-4a3a-881c-da904d3cf21c"
      },
      {
        "step": 3,
        "lessonId": "33ee4b42-89e9-47a7-b72c-2c34cd7666c0"
      },
      {
        "step": 4,
        "lessonId": "35aab924-50ab-45b6-8def-1b6cf2bc86dc"
      },
      {
        "step": 5,
        "lessonId": "c99592d3-2682-41ef-82f0-81e06ebed18d"
      },
      {
        "step": 6,
        "lessonId": "1aeec9a2-8741-4de9-95bf-9bf8dafa0fcc"
      },
      {
        "step": 7,
        "lessonId": "fffcbea2-b6f6-4756-b37e-77d3988ec440"
      },
      {
        "step": 8,
        "lessonId": "69994bcf-984d-4445-b0d0-620d06a42e0d"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 3,
    "courseId": "37cdc861-10e8-4a63-ac71-005e211c2ca5",
    "steps": [
      {
        "step": 1,
        "lessonId": "182e84be-7719-4308-b070-1c3e5da9ed2a"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 4,
    "courseId": "8dc05e8f-a728-4bff-ad7b-4d0c4d87521d",
    "steps": [
      {
        "step": 1,
        "lessonId": "35016fa2-3750-4aeb-b880-cfa69bada4cb"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 5,
    "courseId": "00ffc360-c606-4a7a-a1e2-2b70041e8b36",
    "steps": [
      {
        "step": 1,
        "lessonId": "7eeb8340-a5cd-46df-8a20-d575ab2439ae"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 6,
    "courseId": "a6b6552f-777a-4c47-8cf6-9108107c4bcb",
    "steps": [
      {
        "step": 1,
        "lessonId": "eb324693-6022-45e6-a4b8-9ce262e86fd5"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 7,
    "courseId": "4900cd31-4c89-4894-abc3-806b4013be19",
    "steps": [
      {
        "step": 1,
        "lessonId": "ef7ef66b-b9d2-4050-b2ac-d95dd3488f9c"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 8,
    "courseId": "569bccd3-3448-48fb-8dc8-55484646628d",
    "steps": [
      {
        "step": 1,
        "lessonId": "b94c8321-1511-4b26-8312-2df7a64fc8e9"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 9,
    "courseId": "d9fd0a23-390a-4545-aa0e-1fd2e21f2933",
    "steps": [
      {
        "step": 1,
        "lessonId": "fb72fe8b-49c4-4dda-9b71-8aa4bd0c67fa"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 10,
    "courseId": "d000abee-d35b-472c-9eec-3ffd91f731ba",
    "steps": [
      {
        "step": 1,
        "lessonId": "bf168d25-8014-4e77-8211-46416ca02227"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 11,
    "courseId": "e1e7aaf9-7d5f-4d96-b0ec-fa8ebbb47ff2",
    "steps": [
      {
        "step": 1,
        "lessonId": "efa1139c-d9dc-48ed-abf2-08c4c2e053fc"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 12,
    "courseId": "ab65e9e5-878d-44b2-98a9-4d83e8002a5a",
    "steps": [
      {
        "step": 1,
        "lessonId": "3996f003-1ae3-4d28-8daf-4ef8a9b71908"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 13,
    "courseId": "b49506bc-cfff-4fb7-b549-02088e76465b",
    "steps": [
      {
        "step": 1,
        "lessonId": "a32b7148-a0bf-4f45-89a4-144dcb77f458"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 14,
    "courseId": "d6e73f14-b02d-4ea6-9949-49c0277b84ba",
    "steps": [
      {
        "step": 1,
        "lessonId": "8c2c3841-9b49-46c6-9804-d7193b9a760e"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 15,
    "courseId": "2f22b855-b5cc-49da-b7fb-bfdf0eecba0b",
    "steps": [
      {
        "step": 1,
        "lessonId": "3b21dd96-2d39-48e4-99f8-9f450037e882"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 16,
    "courseId": "6c704091-4111-480e-be4e-038c2a12540c",
    "steps": [
      {
        "step": 1,
        "lessonId": "ac112c42-0924-4970-8290-780246aec54e"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 17,
    "courseId": "097bfeaa-9570-408e-b12c-c1518698eaa1",
    "steps": [
      {
        "step": 1,
        "lessonId": "8d7bb08b-68b5-4315-9301-b9441e59d48e"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 18,
    "courseId": "e301d991-0d6c-4811-8e92-55d47ac996ee",
    "steps": [
      {
        "step": 1,
        "lessonId": "d9848b12-50ef-4a83-b96a-3466e774fa9b"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 19,
    "courseId": "192930b6-1a9f-4b57-b652-744dd9fc01a9",
    "steps": [
      {
        "step": 1,
        "lessonId": "e196cdec-af71-4a87-95db-68a50967d603"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 20,
    "courseId": "4592b7b2-2991-4aed-ab07-798c77b6ffd9",
    "steps": [
      {
        "step": 1,
        "lessonId": "db95dcc8-e4b9-4285-919d-4396934ebe81"
      }
    ]
  },
  {
    "language": "yoruba",
    "journey": 21,
    "courseId": "f6d345f4-f1c6-4e39-b8b5-8ed84727c913",
    "steps": [
      {
        "step": 1,
        "lessonId": "adec8446-640d-4792-9019-f5a8b00a421b"
      }
    ]
  }
];

type RoutePair = {source: string; destination: string};
type StepView = "intro" | "bites" | "completed";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const slug = /^[a-z][a-z0-9-]*$/;
const validNumber = (n: number) => Number.isSafeInteger(n) && n > 0;
const legacyCourse = (courseId: unknown) => "/lesson/" + encodeURIComponent(String(courseId));
const legacyStep = (courseId: unknown, lessonId: unknown, view: StepView) =>
  legacyCourse(courseId) + "/" + encodeURIComponent(String(lessonId)) + (view === "intro" ? "/learn-intro" : view === "completed" ? "/completed" : "");
const basePath = (j: JourneyAlias) => "/" + j.language + "/j" + j.journey;
const stepPath = (j: JourneyAlias, step: number, view: StepView) =>
  basePath(j) + "/step" + step + (view === "bites" ? "/bites" : view === "completed" ? "/completed" : "");

export function buildLessonRewrites(registry: readonly JourneyAlias[] = journeyAliases): RoutePair[] {
  const sources = new Set<string>(), destinations = new Set<string>();
  const pairs: RoutePair[] = [];
  const add = (source: string, destination: string) => {
    if (sources.has(source) || destinations.has(destination)) throw new Error("Duplicate curriculum route alias");
    sources.add(source); destinations.add(destination); pairs.push({source, destination});
  };
  for (const j of registry) {
    if (!slug.test(j.language) || !validNumber(j.journey) || !uuid.test(j.courseId)) throw new Error("Invalid Journey route alias");
    add(basePath(j), legacyCourse(j.courseId));
    const lessonIds = new Set<string>();
    for (const s of j.steps) {
      if (!validNumber(s.step) || !uuid.test(s.lessonId) || lessonIds.has(s.lessonId)) throw new Error("Invalid Step route alias");
      lessonIds.add(s.lessonId);
      for (const view of ["intro", "bites", "completed"] as const) add(stepPath(j, s.step, view), legacyStep(j.courseId, s.lessonId, view));
    }
  }
  return pairs;
}

export function journeyHref(courseId: unknown): string {
  const j = journeyAliases.find(item => item.courseId === courseId);
  return j ? basePath(j) : legacyCourse(courseId);
}

export function stepHref(courseId: unknown, lessonId: unknown, view: StepView = "intro"): string {
  const j = journeyAliases.find(item => item.courseId === courseId);
  const s = j?.steps.find(item => item.lessonId === lessonId);
  return j && s ? stepPath(j, s.step, view) : legacyStep(courseId, lessonId, view);
}

