import axiosInstance from "../../axiosInstance";
import { parseFoundationResponse } from "@/lib/lessons/foundationVocabulary";
export async function getLearnerFoundationVocabulary(lessonId:string,signal?:AbortSignal) {
  const response=await axiosInstance.get("/lessons/lessons/"+encodeURIComponent(lessonId)+"/foundation-vocabulary",{signal});
  return parseFoundationResponse(response.data?.data,lessonId);
}
