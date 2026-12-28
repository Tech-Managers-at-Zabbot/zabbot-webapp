import React from 'react';
import Image from 'next/image';
import { PronunciationProps } from '../types';

import { usePronunciationFeedback } from '@/services/generalApi/pronounciations/mutation';
import ScoreBar from '@/components/general/Scorebar';
import ParaPitchGraph, { type ParaPitchFeedback } from '@/components/general/ParaPitchGraph';
import ParaScoringDiagnosticsPanel, { type ParaScoringDiagnostics } from '@/components/general/ParaScoringDiagnosticsPanel';
import ParaPointsStatus from '@/components/general/ParaPointsStatus';
import { convertRecordingToWav } from '@/lib/audio/convertRecordingToWav';
import { formatYorubaDisplayWord, formatTonePattern } from '@/lib/para/formatTone';
import { selectParaReferenceVoice } from '@/lib/para/referenceEligibility';
import { isSubscriptionRequiredError, subscriptionRequiredMessage } from "@/lib/subscription-gating/subscriptionErrors";
import SubscriptionRequiredNotice from "@/components/general/SubscriptionRequiredNotice";

const generateRandomString = (length = 6) => {
    return Math.random().toString(36).substring(2, 2 + length);
}

type ProcessedData = {
    embeddingSimilarity: number;
    finalScore: number;
    plot: string;
    remark: string;
    textSimilarity: number;
    pitchFeedback?: ParaPitchFeedback | null;
    scoringDiagnostics?: ParaScoringDiagnostics | null;
    pointsAwardStatus?: 'processed' | 'pending' | 'unavailable' | 'disabled';
    pointsAwardReference?: string;
};

type ReferenceVoice = 'maleVoice' | 'femaleVoice';

// Pick a reference once when a new word practice screen mounts. The parent
// keys this screen by pronunciation id, so switching words makes a new choice.
// Listen and scoring must always use the same choice throughout this screen.
const PwpTipScreen: React.FC<{ data: PronunciationProps }> = ({ data }) => {
    const [referenceVoice] = React.useState<ReferenceVoice>(
        () => selectParaReferenceVoice(data.id)
    );
    const [speaking, setSpeaking] = React.useState(false);
    const [isRecording, setIsRecording] = React.useState(false);
    const [isProcessingRecord, setIsProcessingRecord] = React.useState(false);
    const [audioURL, setAudioURL] = React.useState<string | null>(null);
    const [wavDownloadUrl, setWavDownloadUrl] = React.useState<string | null>(null);
    const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
    const chunks = React.useRef<Blob[]>([]);
    const randomSuffix = generateRandomString();
    const [processedData, setProcessedData] = React.useState<ProcessedData | null>(null);
    const [feedbackError, setFeedbackError] = React.useState<{ message: string; subscriptionRequired: boolean } | null>(null);

    const { mutateAsync: getPronunciationFeedback, isPending: getFeedbackLoading } =
        usePronunciationFeedback();

    const handleListen = async (audioFile: string | undefined) => {
        if (isRecording || isProcessingRecord || getFeedbackLoading) return;
        if (!audioFile) {
            console.error("No audio file provided");
            return;
        }

        try {
            const audio = new Audio(audioFile);

            audio.onplaying = () => {
                setSpeaking(true);
            };

            // Listen for when audio finishes
            audio.onended = () => {
                setSpeaking(false);
            };

            // Optional: handle loading errors
            audio.onerror = (err) => {
                console.error('Audio playback error:', err);
                setSpeaking(false);
            };

            await audio.play();
        } catch (error) {
            console.error("Error playing audio:", error);
        }
    };

    const startRecording = async () => {
        if (speaking || isProcessingRecord || getFeedbackLoading) return;
        try {
            // A new attempt must not display the preceding recording’s graph or score.
            setProcessedData(null);
            setFeedbackError(null);
            if (audioURL) URL.revokeObjectURL(audioURL);
            setAudioURL(null);
            setWavDownloadUrl(null);
            chunks.current = [];
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunks.current.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                setIsProcessingRecord(true)
                // Use the format actually produced by MediaRecorder. Relabeling
                // WebM/MP4 data as WAV can prevent backend transcription.
                const recordedType = mediaRecorder.mimeType || chunks.current[0]?.type || "audio/webm";
                const mimeType = recordedType.split(";")[0];
                const extension = mimeType.includes("webm") ? "webm" :
                    mimeType.includes("ogg") ? "ogg" :
                    mimeType.includes("mp4") ? "m4a" :
                    mimeType.includes("wav") ? "wav" : "webm";
                const blob = new Blob(chunks.current, { type: recordedType });

                chunks.current = [];
                // Playback and download use real PCM WAV bytes when conversion
                // succeeds. Keep the original browser blob for API upload.
                let playback = blob;
                let convertedToWav = false;
                try {
                    playback = await convertRecordingToWav(blob);
                    convertedToWav = true;
                } catch (conversionError) {
                    console.error("Unable to convert recording to WAV", conversionError);
                }
                const url = URL.createObjectURL(playback);
                setAudioURL(url);
                setWavDownloadUrl(convertedToWav ? url : null);
                const fileName = `recording-${randomSuffix}.${extension}`;

                const formData = new FormData();
                formData.append("file", blob, fileName);
                formData.append("voice", referenceVoice);

                try {
                    const feedbackRes = await getPronunciationFeedback({ id: data?.id, payload: formData });

                    if (!feedbackRes) {
                        setFeedbackError({ message: "Pàrà returned no comparison result. Please try recording again.", subscriptionRequired: false });
                        setIsProcessingRecord(false);
                        return;
                    }

                    if (feedbackRes?.status === 'success' && feedbackRes?.data &&
                        Number.isFinite(Number(feedbackRes.data.finalScore))) {
                        // Handle successful feedback response
                        setProcessedData({
                            embeddingSimilarity: feedbackRes.data?.embeddingSimilarity,
                            finalScore: Number(feedbackRes.data.finalScore),
                            plot: feedbackRes.data?.plot,
                            remark: feedbackRes.data?.remark,
                            textSimilarity: feedbackRes.data?.textSimilarity,
                            pitchFeedback: feedbackRes.data?.pitchFeedback,
                            scoringDiagnostics: feedbackRes.data?.scoringDiagnostics,
                            pointsAwardStatus: feedbackRes.data?.pointsAwardStatus,
                            pointsAwardReference: feedbackRes.data?.pointsAwardReference,
                        });

                        setIsProcessingRecord(false);
                    } else {
                        setFeedbackError({ message: feedbackRes?.message || "Pàrà could not calculate a score. Please try again.", subscriptionRequired: false });
                        setIsProcessingRecord(false);
                    }

                } catch (error) {
                    const apiError = error as { response?: { status?: number; data?: { code?: string; message?: string } } };
                    const subscriptionRequired = isSubscriptionRequiredError(error);
                    setFeedbackError({
                        message: subscriptionRequired
                            ? subscriptionRequiredMessage("para")
                            : apiError.response?.data?.message || "Pàrà comparison failed. Please try again.",
                        subscriptionRequired,
                    });
                    setIsProcessingRecord(false);
                    console.error("Pàrà feedback request failed:", error);
                }
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Error accessing microphone:", err);
        }
    };

    const stopRecording = () => {
        mediaRecorderRef.current?.stop();
        mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
        setIsRecording(false);
    };

    return (
        <div className="mt-10 p-3 sm:p-6 lg:p-10 border-[6px] border-solid gradient-border border-r-8 lg:ml-5 min-w-0 bg-[#00527849]">
            <div className='flex flex-col justify-center' style={{
                fontFamily: "Lexend", textAlign: "center"
            }}>
                <div className='text-[#FCFFFF] mb-1 text-[25px] md:text-[30px] lg:text-[44px]'>{formatYorubaDisplayWord(data.yorubaWord)}</div>

                <div className='text-[#F9C10F] mb-4 text-[18px] md:text-[20px] lg:text-[26px]'>{formatTonePattern(data.tone)}</div>

                {speaking && (<div className='text-white text-l justify-center items-center flex p-2'><Image src='/general/song-icon.svg' alt="song-icon" height={15} width={15} /> Playing audio. </div>)}
                {isRecording && (
                    <div className='flex flex-col justify-center items-center gap-2 mb-4'>
                        <div className='m-0.5'><Image src='/general/zabbot-audio-wave-red.gif' alt="audio-wave-icon" height={70} width={200} /></div>
                        <div className='text-[#FBCCBD] text-l justify-center items-center flex p-2'><Image src='/general/recording-circle-icon.svg' alt="song-icon" height={40} width={40} className='pr-1.5' /> Recording in Progress </div>
                    </div>
                )}

                {feedbackError && (feedbackError.subscriptionRequired
                    ? <SubscriptionRequiredNotice message={feedbackError.message} />
                    : <div role="alert" className='text-[#FFDBD2] text-center p-2'>{feedbackError.message}</div>
                )}

                {isProcessingRecord && (<div className='text-[#f7f7f7] text-[16px] lg:text-[20px] justify-center items-center flex p-2'><Image src='/general/recording-circle-icon.svg' alt="song-icon" height={40} width={40} /> Recorded Audio Processing in Progress </div>)}

                <div className='flex flex-col lg:flex-row justify-center items-center gap-2 mb-4'>
                    <button
                        onClick={() => handleListen(data[referenceVoice])}
                        disabled={speaking || isRecording || isProcessingRecord || getFeedbackLoading}
                        className="bg-[#42C2FE] cursor-pointer flex justify-center text-white px-4 py-2 mt-3 rounded hover:bg-[#42C2FE]-500 w-full max-w-[240px] sm:w-auto sm:min-w-[175px] disabled:opacity-50 disabled:cursor-not-allowed"
                    > <Image src='/general/song-icon.svg' alt="song-icon" height={15} width={15} className='mr-4' />
                        {!getFeedbackLoading && speaking ? 'Listening...' : 'Listen'}
                    </button>

                    <button
                        onClick={isRecording ? stopRecording : startRecording}
                        disabled={speaking || isProcessingRecord || getFeedbackLoading}
                        className={`bg-[#F15B29] flex justify-center cursor-pointer text-white px-4 py-2 mt-3 rounded hover:bg-[#F15B29]-700 w-full max-w-[240px] sm:w-auto sm:min-w-[175px] ${isRecording ? 'bg-[#F15B29] hover:bg-[#f15b29]-500' : 'bg-[#03A7F3] hover:bg-[#03A7F3]-500'} disabled:opacity-50 disabled:cursor-not-allowed`}
                    > <Image src='/general/record-mic-icon.svg' alt="song-icon" height={15} width={15} className='mr-4' />
                        {isRecording ? 'Stop Recording' : 'Record'}
                    </button>
                </div>

                {audioURL && (
                    <div className="mx-auto mt-4 flex w-full min-w-0 max-w-sm flex-col items-center gap-2 overflow-visible">
                        {/* Reserve the full native control height on mobile Safari. */}
                        <audio
                            controls
                            src={audioURL}
                            aria-label="Play your recorded pronunciation"
                            className="block h-16 min-h-16 w-full min-w-0 shrink-0"
                        />
                        {wavDownloadUrl && (
                            <a href={wavDownloadUrl} download={`para-recording-${randomSuffix}.wav`} className="inline-flex min-h-11 items-center justify-center text-white underline">Download WAV</a>
                        )}
                    </div>
                )}

                {processedData && (
                    <div className='flex justify-center items-center mt-[15px] gap-2 flex-col'>
                        {processedData.remark?.length > 0 && (
                            <div className='rounded-[6px] text-[#FCFFFF] text-[16px] md:text-[18px] lg:text-[20px]'>{processedData.remark}</div>
                        )}

                        {Number.isFinite(processedData.finalScore) && (
                            <div className='flex flex-col items-center w-full'>
                                <ScoreBar finalScore={processedData.finalScore} />
                            </div>
                        )}

                        {processedData.pointsAwardStatus && <ParaPointsStatus key={processedData.pointsAwardReference ?? 'current-attempt'} status={processedData.pointsAwardStatus} />}
                        {processedData.pitchFeedback && <ParaPitchGraph feedback={processedData.pitchFeedback} />}
                        {processedData.scoringDiagnostics && <ParaScoringDiagnosticsPanel diagnostics={processedData.scoringDiagnostics} />}
                        {!processedData.pitchFeedback && processedData.plot && (
                            <div className='flex flex-col items-center gap-2'>
                                <div className='w-150 h-70 justify-center items-center relative bg-white hidden lg:flex'>
                                    <Image src={processedData.plot} alt="Reference and learner waveform overlay" fill quality={99} />
                                </div>
                            </div>
                        )}
                    </div>
                )}

            </div>
        </div>
    );
};

export default PwpTipScreen;