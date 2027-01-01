/**
 * Stable, reviewed URL identifiers; not mutable curriculum display order.
 * The Staging inventory was reconciled on 2027-01-01. Append new entries; never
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
      },
      {
        "step": 9,
        "lessonId": "c202a55d-fdf7-4cc3-aeaa-16be0dc5a3bc"
      },
      {
        "step": 10,
        "lessonId": "f9b93aa4-4230-4d79-88c0-197caa3bead0"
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
      },
      {
        "step": 2,
        "lessonId": "a6acdb6e-ac55-4ae0-ab8a-21a25a610ad0"
      },
      {
        "step": 3,
        "lessonId": "ea7aa9dc-bf1d-4d26-9b19-7fca8324ee13"
      },
      {
        "step": 4,
        "lessonId": "472ddedb-bd1d-4227-b9e4-26cd2276e815"
      },
      {
        "step": 5,
        "lessonId": "f946cb01-99c8-431c-8180-59c5065a4ecc"
      },
      {
        "step": 6,
        "lessonId": "c2847410-9278-4458-ad0d-5bf33393119b"
      },
      {
        "step": 7,
        "lessonId": "0281a550-af15-410c-a641-b5d5a8170e93"
      },
      {
        "step": 8,
        "lessonId": "488ea9ce-3d2d-499f-a7a6-0401bac27262"
      },
      {
        "step": 9,
        "lessonId": "7491e4fe-e91a-45b1-ae49-99d140fc8289"
      },
      {
        "step": 10,
        "lessonId": "ef2c5dc5-0cf3-4abc-864a-a69c16c45fcb"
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
      },
      {
        "step": 2,
        "lessonId": "1a8672e6-884e-488a-a9be-84228317eb87"
      },
      {
        "step": 3,
        "lessonId": "d255dd74-a401-43bb-b0be-afd8d90f1e6e"
      },
      {
        "step": 4,
        "lessonId": "21281dcd-0394-4a22-af52-b39dfdd0adb2"
      },
      {
        "step": 5,
        "lessonId": "0c89ffb8-3051-4a32-8089-382bb0402b9f"
      },
      {
        "step": 6,
        "lessonId": "5c8b6ab4-a5aa-4f84-a49c-c4acb779ae97"
      },
      {
        "step": 7,
        "lessonId": "d8eb77d5-fa57-479f-982c-0cebfb5d1e9f"
      },
      {
        "step": 8,
        "lessonId": "586c1710-4930-4bf2-9b13-7781b4156154"
      },
      {
        "step": 9,
        "lessonId": "846ae5de-dd09-48c0-99df-9a8171666d0c"
      },
      {
        "step": 10,
        "lessonId": "7851f9fd-59b8-4e61-9808-f1ce67f652aa"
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
      },
      {
        "step": 2,
        "lessonId": "dcd70a2d-52d5-45b7-b3e1-373e4a04cb87"
      },
      {
        "step": 3,
        "lessonId": "3135d72e-723e-4fa7-8f54-25699ec57e63"
      },
      {
        "step": 4,
        "lessonId": "3af552ad-bebc-4470-ac18-4709e216a0b7"
      },
      {
        "step": 5,
        "lessonId": "ddc61ad2-3768-48d6-81c3-6c1ea7f01710"
      },
      {
        "step": 6,
        "lessonId": "fe9eadf1-9f04-41d3-8f35-003f4f5f8d78"
      },
      {
        "step": 7,
        "lessonId": "672a9f75-122d-4f40-b29a-f96913ae6655"
      },
      {
        "step": 8,
        "lessonId": "beb99d56-7339-47ae-987e-160f5f5b34ed"
      },
      {
        "step": 9,
        "lessonId": "b7fff2a7-6b24-407d-9e26-4536fa49548e"
      },
      {
        "step": 10,
        "lessonId": "5f1fc3f8-46d6-4632-8e3f-53e7b8ecc8c2"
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
      },
      {
        "step": 2,
        "lessonId": "f65fdc5f-5437-43a4-b63b-13df2c8ed59e"
      },
      {
        "step": 3,
        "lessonId": "978607f4-9f87-4efb-a08d-ba6711d7904d"
      },
      {
        "step": 4,
        "lessonId": "6ebaffa2-b54e-44e9-a0e2-4afaba3bac60"
      },
      {
        "step": 5,
        "lessonId": "2808c6df-efd3-43d8-a6f1-693692955e24"
      },
      {
        "step": 6,
        "lessonId": "0ffdafda-158a-4910-9fac-466ba7be0dde"
      },
      {
        "step": 7,
        "lessonId": "9ea94c32-81fa-4da4-8718-9caa3399df21"
      },
      {
        "step": 8,
        "lessonId": "43d819cd-742d-4723-93df-77af3ebcf07f"
      },
      {
        "step": 9,
        "lessonId": "8f2e246b-6f9d-4043-bc10-8f2c0a2a766d"
      },
      {
        "step": 10,
        "lessonId": "63f09559-5a56-44a1-b237-4545d7ff98bb"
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
      },
      {
        "step": 2,
        "lessonId": "96777e2c-c7ac-4324-81f1-19f89bea33e5"
      },
      {
        "step": 3,
        "lessonId": "0da78b21-e883-4286-8e9f-d5e582a837f3"
      },
      {
        "step": 4,
        "lessonId": "fe793b35-4fa0-4214-b77f-d95e8c822ed5"
      },
      {
        "step": 5,
        "lessonId": "4322b826-519e-45d2-8bec-05bcb83909dd"
      },
      {
        "step": 6,
        "lessonId": "3d76c945-67af-48e5-8101-0e85a71d6f65"
      },
      {
        "step": 7,
        "lessonId": "0557f4ed-6d0c-4f80-a7c1-b29e9f7e7dab"
      },
      {
        "step": 8,
        "lessonId": "9e8cbb56-f08f-4b5f-b0e8-cb7c60bc9708"
      },
      {
        "step": 9,
        "lessonId": "ed17f702-744a-4287-808c-06b0e4f7e40f"
      },
      {
        "step": 10,
        "lessonId": "a72d5ace-1e15-4487-8080-a5ed1a888e0d"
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
      },
      {
        "step": 2,
        "lessonId": "28b64a0e-e7bb-4ead-9bbd-442c821a4106"
      },
      {
        "step": 3,
        "lessonId": "d8acce53-8a76-4655-a915-b5f3be50aec5"
      },
      {
        "step": 4,
        "lessonId": "1ca154f8-cb49-4da4-8a5c-3b69baf64e43"
      },
      {
        "step": 5,
        "lessonId": "3827742c-fa1f-4c16-b5c7-4c4b649463fc"
      },
      {
        "step": 6,
        "lessonId": "cc1e3f43-f3c6-4caa-9a31-e410ebb058ba"
      },
      {
        "step": 7,
        "lessonId": "08f99473-180a-4e50-91fc-341e8c729fd5"
      },
      {
        "step": 8,
        "lessonId": "661a74d3-1c5a-4bc0-b201-424bbcc7c595"
      },
      {
        "step": 9,
        "lessonId": "5cde7957-460e-42ea-9a9d-4d85a4b7bf28"
      },
      {
        "step": 10,
        "lessonId": "f5de1d1b-d5de-48ec-90eb-72b4359213d0"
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
      },
      {
        "step": 2,
        "lessonId": "880159d6-6da4-46cc-ab6b-8efe87679cf8"
      },
      {
        "step": 3,
        "lessonId": "8040f886-34fc-4553-b452-3b4a20cac977"
      },
      {
        "step": 4,
        "lessonId": "a855733e-054f-40b7-8e83-74357c477e90"
      },
      {
        "step": 5,
        "lessonId": "3dc877b8-a380-40a4-8707-acd325db775b"
      },
      {
        "step": 6,
        "lessonId": "309176a4-df8d-453c-a97c-f9c50b9523ca"
      },
      {
        "step": 7,
        "lessonId": "bb19b71f-a109-41e7-9c52-2903abb8d3cc"
      },
      {
        "step": 8,
        "lessonId": "96e64dd0-8161-47d7-a475-a392818ef639"
      },
      {
        "step": 9,
        "lessonId": "86058f11-e014-44a7-840b-9495c94de532"
      },
      {
        "step": 10,
        "lessonId": "2fef510a-6fb5-42ed-802e-13e9c9dd6d9e"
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
      },
      {
        "step": 2,
        "lessonId": "d537c2d6-ebd4-41d7-b91f-705de675504b"
      },
      {
        "step": 3,
        "lessonId": "9a85135d-b7e5-45f9-863c-a59ba5ac1572"
      },
      {
        "step": 4,
        "lessonId": "5b58738f-2f32-4211-b2d2-f1c9f5fddd29"
      },
      {
        "step": 5,
        "lessonId": "1b004f7e-127f-41b7-a287-9ddeec1639fd"
      },
      {
        "step": 6,
        "lessonId": "25a262e8-e74d-4c2c-af69-e9c48fe36b04"
      },
      {
        "step": 7,
        "lessonId": "a9b891f8-c7fe-44fd-a3d7-32fa8ea94c97"
      },
      {
        "step": 8,
        "lessonId": "2712275a-c9f0-407c-a4e6-2739becde008"
      },
      {
        "step": 9,
        "lessonId": "5bd29474-d1c9-4b67-a515-17bf143f1831"
      },
      {
        "step": 10,
        "lessonId": "58685063-2ca3-4aa3-869f-605c40bfac98"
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
      },
      {
        "step": 2,
        "lessonId": "01af389c-2f74-4ecc-9d60-a0a745ecf3fd"
      },
      {
        "step": 3,
        "lessonId": "08d1b3a8-a5a4-432a-a2d4-8d8564ec3981"
      },
      {
        "step": 4,
        "lessonId": "6a8e0c57-72db-44fd-983c-d23cc875733f"
      },
      {
        "step": 5,
        "lessonId": "29ccf65f-8005-4216-b269-3df7cf8b8751"
      },
      {
        "step": 6,
        "lessonId": "273d340a-eded-4411-b97f-d37516867219"
      },
      {
        "step": 7,
        "lessonId": "f83f0f37-5cc5-4758-8a9e-2e163dc9d106"
      },
      {
        "step": 8,
        "lessonId": "7c2971ff-5224-4e7d-b4cb-3edeb6435e69"
      },
      {
        "step": 9,
        "lessonId": "bd79e14b-d89b-42e3-9023-8b4deb3f5c04"
      },
      {
        "step": 10,
        "lessonId": "1e3a7b4b-15d3-4180-9a2d-e670f9330266"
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
      },
      {
        "step": 2,
        "lessonId": "f4c054ec-5348-442e-ad6e-fd8186f8a4a3"
      },
      {
        "step": 3,
        "lessonId": "32ad03a5-2322-4d47-b9ec-1d7da7e8f024"
      },
      {
        "step": 4,
        "lessonId": "4c9cf65b-b334-49f1-aa51-dd7963163cc3"
      },
      {
        "step": 5,
        "lessonId": "4c55966a-3a04-4096-92c5-85ebfac7a732"
      },
      {
        "step": 6,
        "lessonId": "be96dce7-3acb-48fb-a28f-e8c41a9fd05a"
      },
      {
        "step": 7,
        "lessonId": "5d9153e1-4f02-4a44-bc8e-822a06ba4f21"
      },
      {
        "step": 8,
        "lessonId": "13955904-4c17-46bf-83b6-36c58a16bfb6"
      },
      {
        "step": 9,
        "lessonId": "dda3a67b-0d44-4581-bbd3-a90c877ece54"
      },
      {
        "step": 10,
        "lessonId": "998d5e1b-d1ac-44f8-b3ca-fd93fd2e1e0f"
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
      },
      {
        "step": 2,
        "lessonId": "879ebce1-6da2-44ab-b6fd-23fbf37d1d83"
      },
      {
        "step": 3,
        "lessonId": "c08b5808-d54a-4ed1-b8c8-f528567578e6"
      },
      {
        "step": 4,
        "lessonId": "77bc52f1-69c9-43c7-8372-eb2954c5c27a"
      },
      {
        "step": 5,
        "lessonId": "c31915a2-8796-4754-9f10-a9a4766a82ad"
      },
      {
        "step": 6,
        "lessonId": "9aba68f5-2c35-426a-becb-d06fd40528da"
      },
      {
        "step": 7,
        "lessonId": "70c18eb6-c3a1-42e4-b0b3-21954c63e358"
      },
      {
        "step": 8,
        "lessonId": "c422b0d5-7925-4871-9f4a-47da21f7968e"
      },
      {
        "step": 9,
        "lessonId": "dd9f0266-9265-4d44-b112-53716a12c522"
      },
      {
        "step": 10,
        "lessonId": "bd6cc321-2b99-417f-b8ec-31c3dbfc1d57"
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
      },
      {
        "step": 2,
        "lessonId": "570e937f-807f-4a38-ac5a-b107a350a0b0"
      },
      {
        "step": 3,
        "lessonId": "a0652d01-9205-4845-9991-16e13d94bdad"
      },
      {
        "step": 4,
        "lessonId": "a342094c-5326-4f26-90e5-695aa7e94bab"
      },
      {
        "step": 5,
        "lessonId": "9cddd50b-6880-4e5d-92f9-59143952f63a"
      },
      {
        "step": 6,
        "lessonId": "76789857-0cd0-4940-9bcb-b0d10a0b1911"
      },
      {
        "step": 7,
        "lessonId": "9ecdd28b-ee40-43aa-a7bf-d408f459260b"
      },
      {
        "step": 8,
        "lessonId": "1fba30c7-745e-48ed-9028-5c39ee6e2671"
      },
      {
        "step": 9,
        "lessonId": "51783c65-6cfb-4ba4-a1da-138310c4c6c2"
      },
      {
        "step": 10,
        "lessonId": "b5451496-33d3-403a-a16e-8f4794fd4384"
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
      },
      {
        "step": 2,
        "lessonId": "d1713b46-f7ec-456b-ac9f-e1077775a33b"
      },
      {
        "step": 3,
        "lessonId": "0b36036e-9434-4102-929d-fb01fbfc36e6"
      },
      {
        "step": 4,
        "lessonId": "738a04f2-97d6-4c8f-b54e-27aa60a091a0"
      },
      {
        "step": 5,
        "lessonId": "f5cd034d-0808-4214-93b6-bee513e9867b"
      },
      {
        "step": 6,
        "lessonId": "f63333c8-b951-4cd4-a8f2-6d35f667b7e2"
      },
      {
        "step": 7,
        "lessonId": "5e067c9e-3c23-48de-af9b-ee90f4692f3b"
      },
      {
        "step": 8,
        "lessonId": "54ff746d-1443-4898-a40e-004754172a9b"
      },
      {
        "step": 9,
        "lessonId": "f265d917-a459-4327-a06f-0b7a9387d3b2"
      },
      {
        "step": 10,
        "lessonId": "78ece1f1-7985-428d-a51a-12d6d3ba6ba3"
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
      },
      {
        "step": 2,
        "lessonId": "72e42c6b-2c65-4e93-a332-0f57f825d758"
      },
      {
        "step": 3,
        "lessonId": "e2163927-4b84-4fd6-84c1-66b0df93d5da"
      },
      {
        "step": 4,
        "lessonId": "ab853b35-f73a-43ca-b98e-eb41a18a860d"
      },
      {
        "step": 5,
        "lessonId": "1be5e718-ff2d-4087-af1c-d66adfa3e0ab"
      },
      {
        "step": 6,
        "lessonId": "7e94a79a-0e37-4399-af26-6511fe1b60fe"
      },
      {
        "step": 7,
        "lessonId": "f2503b8a-0390-45c2-a862-e4e8ba67890a"
      },
      {
        "step": 8,
        "lessonId": "b7b4333f-1946-4b64-8d99-7fbd63e9de69"
      },
      {
        "step": 9,
        "lessonId": "26890560-7652-4693-bbb4-0475690896bf"
      },
      {
        "step": 10,
        "lessonId": "795c6218-68ec-4c1a-a279-a94a471abc1b"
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
      },
      {
        "step": 2,
        "lessonId": "5e1eb516-c0cc-491c-a0da-d41e142e17dc"
      },
      {
        "step": 3,
        "lessonId": "c89ee32b-48b7-4f42-9aef-5b44253e60b6"
      },
      {
        "step": 4,
        "lessonId": "7303a4ae-34c1-4fd8-a9b1-fc5ec6dd99ac"
      },
      {
        "step": 5,
        "lessonId": "84c91b05-6e06-408a-a42b-5c3e548bae57"
      },
      {
        "step": 6,
        "lessonId": "15c2607c-5b03-4331-9939-a3aaf3147b2c"
      },
      {
        "step": 7,
        "lessonId": "6b058ddd-f877-4391-8863-2f4057f16e17"
      },
      {
        "step": 8,
        "lessonId": "c523674e-c82f-477f-baaf-39eeedc859f9"
      },
      {
        "step": 9,
        "lessonId": "fa055ae3-13b4-4f10-b05b-a61fbbc62870"
      },
      {
        "step": 10,
        "lessonId": "278a25ac-aa71-4ac3-be8a-6c1d00c51b89"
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
      },
      {
        "step": 2,
        "lessonId": "22eab422-76a3-4c0d-a619-1bff8d06f6aa"
      },
      {
        "step": 3,
        "lessonId": "015b8758-64a3-4681-baaa-fdee890a982a"
      },
      {
        "step": 4,
        "lessonId": "f7a407a7-edc5-44cd-9f25-f3ef461f11cd"
      },
      {
        "step": 5,
        "lessonId": "2c0ce2f0-4ada-4619-84a0-67827914141c"
      },
      {
        "step": 6,
        "lessonId": "e6615ce2-4d99-486b-9da1-00033359d987"
      },
      {
        "step": 7,
        "lessonId": "18d3c3bf-1008-4c00-9b81-7c681182b711"
      },
      {
        "step": 8,
        "lessonId": "2f0b2b94-b3f1-4407-85cc-9b0884d43f2c"
      },
      {
        "step": 9,
        "lessonId": "7aa75bb6-00c6-4877-b021-9948cc6249a8"
      },
      {
        "step": 10,
        "lessonId": "75c9ddc1-a161-4e4c-803c-06ddbee239dd"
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
      },
      {
        "step": 2,
        "lessonId": "186eaeca-0cb3-4551-838d-8c3f448784d5"
      },
      {
        "step": 3,
        "lessonId": "317d0211-5f23-4d23-a64f-890084e23639"
      },
      {
        "step": 4,
        "lessonId": "4a80e6e2-08f4-4f65-b03f-906dbb3f1e47"
      },
      {
        "step": 5,
        "lessonId": "eb7455f7-a514-44a9-9dba-59ce19aa6ba5"
      },
      {
        "step": 6,
        "lessonId": "d4e95ca8-3941-4f69-aa96-7455e1db0e47"
      },
      {
        "step": 7,
        "lessonId": "60797c4c-fbf0-4f83-92f2-0a4fef3f7b1d"
      },
      {
        "step": 8,
        "lessonId": "5df23648-38bc-448d-9440-597268ec649b"
      },
      {
        "step": 9,
        "lessonId": "0437b82d-2c56-4b84-be17-545b7952eaa3"
      },
      {
        "step": 10,
        "lessonId": "afd00ae9-d682-4256-be6b-49fa310679f7"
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
      },
      {
        "step": 2,
        "lessonId": "48760bd0-c717-4eb2-806d-b4cbfd531382"
      },
      {
        "step": 3,
        "lessonId": "9e1b8595-43fb-4ee7-835f-e2464cb68ba1"
      },
      {
        "step": 4,
        "lessonId": "9ba76ab7-8c57-4482-848f-4c4ace317c69"
      },
      {
        "step": 5,
        "lessonId": "918b652c-40a5-4286-b975-ee76731ca3e1"
      },
      {
        "step": 6,
        "lessonId": "52702c06-dfb5-47ea-a4ec-3ecdade764d4"
      },
      {
        "step": 7,
        "lessonId": "4eca3b0a-690d-4ab3-bb66-0d3b262c6784"
      },
      {
        "step": 8,
        "lessonId": "583eb6d7-e810-45b9-85a7-439d2a55a9aa"
      },
      {
        "step": 9,
        "lessonId": "3ec12277-df9e-4328-9d04-04eea8e11d58"
      },
      {
        "step": 10,
        "lessonId": "79ba2f35-2e3a-4449-aea5-9a662c67d039"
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
      },
      {
        "step": 2,
        "lessonId": "04eb9b9f-db69-4d47-8ce8-fc3afbac88a3"
      },
      {
        "step": 3,
        "lessonId": "6c9e1da6-cf4e-4404-9396-a61af422a0f5"
      },
      {
        "step": 4,
        "lessonId": "29ce8278-74b4-4d74-a2cc-3b8e21e1f051"
      },
      {
        "step": 5,
        "lessonId": "bc995a3a-3c2b-42d6-95ce-390494c45a60"
      },
      {
        "step": 6,
        "lessonId": "b8a865c6-0d62-4cf2-af4d-a68de7a11ac3"
      },
      {
        "step": 7,
        "lessonId": "408e26c0-601d-4f65-8952-16236b29279e"
      },
      {
        "step": 8,
        "lessonId": "ea3096aa-8daf-4fa0-bfd9-dbe24f6b7ae8"
      },
      {
        "step": 9,
        "lessonId": "f221e725-f002-475f-9cb8-952db05b144a"
      },
      {
        "step": 10,
        "lessonId": "fba4c629-27f1-464d-a0b3-363edfc6b180"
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

