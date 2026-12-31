import axiosInstance from "../../axiosInstance";
import { parseFoundationResponse, parseBiteBreakdownResponse } from "@/lib/lessons/foundationVocabulary";
export async function getLearnerFoundationVocabulary(lessonId:string,signal?:AbortSignal) {
  const response=await axiosInstance.get("/lessons/lessons/"+encodeURIComponent(lessonId)+"/foundation-vocabulary",{signal});
  return parseFoundationResponse(response.data?.data,lessonId);
}


export async function getLearnerBiteBreakdown(lessonId:string,contentId:string,signal?:AbortSignal){
  const response=await axiosInstance.get("/lessons/lessons/"+encodeURIComponent(lessonId)+"/bites/"+encodeURIComponent(contentId)+"/word-breakdown",{signal});
  return parseBiteBreakdownResponse(response.data?.data,lessonId,contentId);
}
