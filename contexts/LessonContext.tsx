
"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useLayoutEffect,
  useRef,
  useMemo,
} from "react";
import { useParams, useRouter } from "next/navigation";
import { stepHref } from "@/lib/lessons/routeAliases";
import {
  getLessonWithContents,
  getUserCourse,
} from "@/services/generalApi/lessons/api";
import { useUser } from "./UserContext";
import { learnerLessonKey, parseStoredJson, restoreLessonPosition, restoreQuizResults, ownsStoredCourse } from "@/lib/lessons/learnerProgressStorage";
import {
  useCreateUserCourse,
  useUpdateUserCourse,
} from "@/services/generalApi/lessons/mutation";
import { useUpdateUserLeaderboard } from "@/services/generalApi/leaderboard/tanstack";

interface Content {
  id: string;
  lessonId: string;
  customText: string;
  translation: string;
  isGrammarRule: boolean;
  sourceType: string;
  ededunPhrases?: any;
}

interface Quiz {
  id: string;
  courseId: string;
  lessonId?: string;
  contentId?: string;
  languageId: string;
  quizType: "MULTIPLE_CHOICE" | "FILL_IN_BLANK";
  instruction: string;
  question: string;
  options?: string[];
  correctOption?: string;
  correctAnswer?: string;
  createdAt: string;
  updatedAt?: string;
}

interface Lesson {
  id: string;
  title: string;
  description: string;
  courseId: string;
  orderNumber: number;
  estimatedDuration: number;
  totalContents: number;
  lessonImg?: string;
}

interface UserCourse {
  id: string;
  userId: string;
  courseId: string;
  lastLessonId?: string;
  lastContentId?: string;
  progress: number;
  isCompleted: boolean;
  lastAccessed?: any;
}

interface QuizResult {
  quizId: string;
  userAnswer: string;
  isCorrect: boolean;
  attemptNumber: number;
  scoreEarned: number;
  timestamp: string;
}

type LessonStep =
  | "intro"
  | "content"
  | "lesson-completed"
  | "quiz"
  | "completed";

interface LessonContextType {
  lesson: Lesson | null;
  contents: Content[];
  lessonQuizzes: Quiz[];
  currentContentIndex: number;
  currentContent: Content | null;
  userCourse: UserCourse | null;
  isLoading: boolean;

  // Quiz-related state
  quizzes: Quiz[];
  currentQuizIndex: number;
  currentQuiz: Quiz | any;
  currentStep: LessonStep;
  quizResults: QuizResult[];

  // Actions
  nextContent: () => void;
  startLesson: () => void;
  previousContent: () => void;
  goToContent: (index: number) => void;
  markContentComplete: () => void;
  completeLesson: () => void;
  navigateToCompletion: () => void;

  // Quiz actions
  nextQuiz: () => void;
  previousQuiz: () => void;
  goToQuiz: (index: number) => void;
  startQuizPhase: () => void;
  totalScore: number;
  currentLessonScore: number;
  submitQuizAnswer: (
    quizId: string,
    userAnswer: string,
    isCorrect: boolean,
    attemptNumber: number,
    scoreEarned: number,
  ) => void;
  completeQuizPhase: () => void;

  // Progress
  progressPercentage: number;
  isFirstContent: boolean;
  isLastContent: boolean;
  isFirstQuiz: boolean;
  isLastQuiz: boolean;
  quizSuccessPercentage: number;
}

const LessonContext = createContext<LessonContextType | undefined>(undefined);

export const useLessonContext = () => {
  const context = useContext(LessonContext);
  if (!context) {
    throw new Error("useLessonContext must be used within a LessonProvider");
  }
  return context;
};

interface LessonProviderProps {
  children: React.ReactNode;
}

export const LessonProvider: React.FC<LessonProviderProps> = ({ children }) => {
  const params = useParams();
  const router = useRouter();
  const {
    mutateAsync: addUserCourse,
    // isPending: createUserCourseLoading
  } = useCreateUserCourse();

  const {
    mutate: userCourseUpdate,
    // isPending: userCourseUpdateLoading
  } = useUpdateUserCourse();

  const { mutate: updateLeaderboard } =
    useUpdateUserLeaderboard();

  const { courseId, lessonId } = params;

  // State
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [lessonQuizzes, setLessonQuizzes] = useState<Quiz[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [currentContentIndex, setCurrentContentIndex] = useState(-1);
  const [userCourse, setUserCourse] = useState<UserCourse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [totalScore, setTotalScore] = useState(0);
  const [currentLessonScore, setCurrentLessonScore] = useState(0);
  const [quizSuccessPercentage, setQuizSuccessPercentage] = useState(0);

  const { userDetails } = useUser();
  const learnerId: string = userDetails?.id || "";
  const languageId: string = userDetails?.languageId || "";
  const scope = learnerLessonKey("lesson_progress", learnerId, lessonId);
  const activeScope = useRef(scope);
  const scopeToken = useMemo(() => ({}), [scope]);
  const activeToken = useRef(scopeToken);
  const [loadedScope, setLoadedScope] = useState("");
  const [failedScope, setFailedScope] = useState("");
  const [courseScope, setCourseScope] = useState("");
  const [hasProgressInteraction, setHasProgressInteraction] = useState(false);
  const ready = !!scope && loadedScope === scope;
  // Invalidate pending callbacks before passive effects can save the old learner state.
  useLayoutEffect(() => {
    activeScope.current = scope;
    activeToken.current = scopeToken;
    return () => { activeScope.current = ""; };
  }, [scope, scopeToken]);

  // Quiz-related state
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(-1);
  const [currentStep, setCurrentStep] = useState<LessonStep>("intro");
  const [quizResults, setQuizResults] = useState<QuizResult[]>([]);

  // Local Storage Keys
  const LESSON_PROGRESS_KEY = scope;
  const USER_COURSE_KEY = learnerLessonKey("user_course", learnerId, courseId);
  const QUIZ_RESULTS_KEY = learnerLessonKey("quiz_results", learnerId, lessonId);

  // Restore only after identity is available. Never use unowned legacy keys.
  useEffect(() => {
    let cancelled = false;
    setLoadedScope("");
    setFailedScope("");
    setCourseScope("");
    setHasProgressInteraction(false);
    setLesson(null);
    setContents([]);
    setLessonQuizzes([]);
    setQuizzes([]);
    setCurrentContentIndex(-1);
    setCurrentQuizIndex(-1);
    setCurrentStep("intro");
    setQuizResults([]);
    setUserCourse(null);
    setTotalScore(0);
    setCurrentLessonScore(0);
    setQuizSuccessPercentage(0);
    setIsLoading(true);
    if (!scope || !USER_COURSE_KEY || !QUIZ_RESULTS_KEY) return;
    const current = () => !cancelled && activeScope.current === scope && activeToken.current === scopeToken;
    const load = async () => {
      try {
        const response = await getLessonWithContents(lessonId);
        if (!current()) return;
        const data = response?.data;
        const nextContents: Content[] = data.contents || [];
        const nextQuizzes: Quiz[] = data.lessonQuizzes || [];
        setLesson(data.lesson);
        setContents(nextContents);
        setLessonQuizzes(nextQuizzes);
        setQuizzes(nextQuizzes);
        const position = restoreLessonPosition(localStorage.getItem(LESSON_PROGRESS_KEY),
          nextContents.length, nextQuizzes.length, nextContents.map(c => c.id));
        setCurrentContentIndex(position.contentIndex);
        setCurrentQuizIndex(position.quizIndex);
        setCurrentStep(position.step);
        setQuizResults(restoreQuizResults(localStorage.getItem(QUIZ_RESULTS_KEY), nextQuizzes.map(q => q.id)));
        setLoadedScope(scope);
      } catch (error) {
        if (current()) {
          setFailedScope(scope);
          console.error("Error loading lesson data:", error);
        }
      } finally {
        if (current()) setIsLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [scope, lessonId, LESSON_PROGRESS_KEY, QUIZ_RESULTS_KEY, USER_COURSE_KEY]);

  // Course state remains backend-owned; reject mismatched identity and stale responses.
  useEffect(() => {
    if (!ready || !languageId || !USER_COURSE_KEY) return;
    let cancelled = false;
    const current = () => !cancelled && activeScope.current === scope && activeToken.current === scopeToken;
    const load = async () => {
      try {
        let record;
        try {
          const response = await getUserCourse(languageId, courseId, lessonId);
          record = response.data;
        } catch (error: any) {
          if (!current()) return;
          if (error.response?.status !== 404) throw error;
          const response = await addUserCourse({
            languageId, courseId,
            userCourseData: { lastLessonId: lessonId, lastContentId: null },
          });
          record = response?.data;
        }
        if (!current() || !ownsStoredCourse(record, learnerId, courseId)) return;
        setUserCourse(record);
        localStorage.setItem(USER_COURSE_KEY, JSON.stringify(record));
        setCourseScope(scope);
      } catch (error) {
        if (current()) console.error("Error in loadOrCreateUserCourse:", error);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [ready, scope, learnerId, languageId, courseId, lessonId, USER_COURSE_KEY, addUserCourse]);

  const saveProgress = useCallback(
    async (
      contentIndex: number,
      quizIndex: number = -1,
      step: LessonStep,
      contentId?: string,
      sendToBackend: boolean = false,
      fromAutoSave: boolean = false,
    ) => {
      if (!ready || (activeScope.current !== scope || activeToken.current !== scopeToken)) return;
      if (!fromAutoSave) setHasProgressInteraction(true);
      const progressData = {
        contentIndex,
        quizIndex,
        step,
        contentId,
        timestamp: new Date().toISOString(),
      };

      localStorage.setItem(LESSON_PROGRESS_KEY, JSON.stringify(progressData));

      if ((!fromAutoSave || hasProgressInteraction) && courseScope === scope && userCourse && ownsStoredCourse(userCourse, learnerId, courseId) && contentId) {
        const totalItems = contents.length + quizzes.length;
        const completedItems =
          Math.max(0, contentIndex + 1) + Math.max(0, quizIndex + 1);
        const progress =
          totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

        const newLastAccessed = new Date().toISOString();

        const updatedUserCourse = {
          ...userCourse,
          isCompleted: progress >= 100 ? true : false,
          lastLessonId: lessonId as string,
          lastContentId: contentId,
          lastAccessed: newLastAccessed,
          progress,
        };

        const { lastAccessed: _prevLastAccessed, ...existingComparable } =
          userCourse;
        const { lastAccessed: _newLastAccessed, ...updatedComparable } =
          updatedUserCourse;
        console.log(_prevLastAccessed);
        console.log(_newLastAccessed);
        if (
          JSON.stringify(existingComparable) !==
          JSON.stringify(updatedComparable)
        ) {
          setUserCourse(updatedUserCourse);
          localStorage.setItem(
            USER_COURSE_KEY,
            JSON.stringify(updatedUserCourse),
          );
        }

        if (sendToBackend) {
          userCourseUpdate(
            {
              languageId: userDetails.languageId,
              courseId,
              updateData: {
                ...updatedUserCourse,
                progress: 100,
                isCompleted: true,
              },
            },
            {
              onSuccess: () => {
                if (activeScope.current === scope && activeToken.current === scopeToken) localStorage.removeItem(USER_COURSE_KEY);
              },
              onError: (error: any) => {
                console.log("failedCompletion", error);
              },
            },
          );
        }
      }
    },
    [ready, scope, scopeToken, courseScope, learnerId, hasProgressInteraction, LESSON_PROGRESS_KEY, userCourse, contents.length, quizzes.length, lessonId, USER_COURSE_KEY, userCourseUpdate, userDetails.languageId, courseId],
  );

  // Content Actions
  const nextContent = useCallback(() => {
    if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
    if (currentContentIndex < contents.length - 1) {
      const newIndex = currentContentIndex + 1;
      setCurrentContentIndex(newIndex);
      saveProgress(
        newIndex,
        currentQuizIndex,
        "content",
        contents[newIndex]?.id,
      );
    } else if (currentContentIndex === contents.length - 1) {
      setCurrentStep("lesson-completed");
      saveProgress(contents.length, currentQuizIndex, "lesson-completed");
    } else if (quizzes.length > 0) {
      // Move to quiz phase after completing all content
      startQuizPhase();
    } else {
      // No quizzes, complete lesson
      completeLesson();
    }
  }, [
    currentContentIndex,
    currentQuizIndex,
    contents,
    quizzes.length,
    saveProgress,
  ]);

  const previousContent = useCallback(() => {
    if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
    if (currentContentIndex > 0) {
      const newIndex = currentContentIndex - 1;
      setCurrentContentIndex(newIndex);
      setCurrentStep("content");
      saveProgress(
        newIndex,
        currentQuizIndex,
        "content",
        contents[newIndex]?.id,
      );
    }
  }, [currentContentIndex, currentQuizIndex, contents, saveProgress]);

  const goToContent = useCallback(
    (index: number) => {
      if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
      if (index >= 0 && index < contents.length) {
        setCurrentContentIndex(index);
        setCurrentStep("content");
        saveProgress(index, currentQuizIndex, "content", contents[index]?.id);
      }
    },
    [contents, currentQuizIndex, saveProgress],
  );

  const startLesson = useCallback(() => {
    if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
    setCurrentContentIndex(0);
    setCurrentStep("content");
    if (contents.length > 0) {
      saveProgress(0, currentQuizIndex, "content", contents[0]?.id);
    }
  }, [contents, currentQuizIndex, saveProgress]);

  // Quiz Actions
  const nextQuiz = useCallback(() => {
    if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
    const isLast = currentQuizIndex >= quizzes.length - 1;

    if (!isLast) {
      const newIndex = currentQuizIndex + 1;
      setCurrentQuizIndex(newIndex);
      saveProgress(currentContentIndex, newIndex, "quiz");
    }

    if (isLast || currentQuizIndex + 1 >= quizzes.length) {
      setCurrentStep("completed");
      saveProgress(currentContentIndex, currentQuizIndex, "completed");
      completeQuizPhase();
    }
  }, [currentQuizIndex, currentContentIndex, quizzes.length, saveProgress]);

  const previousQuiz = useCallback(() => {
    if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
    if (currentQuizIndex > 0) {
      const newIndex = currentQuizIndex - 1;
      setCurrentQuizIndex(newIndex);
      saveProgress(currentContentIndex, newIndex, "quiz");
    } else {
      // Go back to content phase
      setCurrentStep("content");
      setCurrentContentIndex(contents.length - 1);
      saveProgress(contents.length - 1, -1, "content");
    }
  }, [currentQuizIndex, currentContentIndex, contents.length, saveProgress]);

  const goToQuiz = useCallback(
    (index: number) => {
      if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
      if (index >= 0 && index < quizzes.length) {
        setCurrentQuizIndex(index);
        setCurrentStep("quiz");
        saveProgress(currentContentIndex, index, "quiz");
      }
    },
    [quizzes.length, currentContentIndex, saveProgress],
  );

  const startQuizPhase = useCallback(() => {
    if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
    if (quizzes.length > 0) {
      setCurrentQuizIndex(0);
      setCurrentStep("quiz");
      saveProgress(currentContentIndex, 0, "quiz");
    } else {
      // No quizzes, go straight to completion
      setCurrentStep("completed");
      saveProgress(currentContentIndex, -1, "completed");
    }
  }, [quizzes.length, currentContentIndex, saveProgress]);

  // In LessonContext - RESTORE THIS
  const submitQuizAnswer = useCallback(
    (
      quizId: string,
      userAnswer: string,
      isCorrect: boolean,
      attemptNumber: number,
      scoreEarned: number,
    ) => {
      if (!ready || (activeScope.current !== scope || activeToken.current !== scopeToken)) return;
      const quizResult: QuizResult = {
        quizId,
        userAnswer,
        isCorrect,
        attemptNumber,
        scoreEarned,
        timestamp: new Date().toISOString(),
      };

      // Keep in state AND localStorage for session persistence
      setQuizResults((prev) => {
        if (activeScope.current !== scope || activeToken.current !== scopeToken) return prev;
        const updated = [
          ...prev.filter((r) => r.quizId !== quizId),
          quizResult,
        ];
        // KEEP THIS - needed for page navigation
        if (activeScope.current === scope && activeToken.current === scopeToken) localStorage.setItem(QUIZ_RESULTS_KEY, JSON.stringify(updated));
        return updated;
      });

      if (isCorrect && scoreEarned > 0) {
        setCurrentLessonScore((prev) => prev + scoreEarned);
        setTotalScore((prev) => prev + scoreEarned);

        if (process.env.NEXT_PUBLIC_ZABBOT_MY_POINTS_V1_ENABLED !== "true") updateLeaderboard({
          formData: {
            scoreToAdd: scoreEarned,
            quizCompleted: true,
            quizCorrect: true,
          },
        });

      } else if (!isCorrect && attemptNumber >= 3) {
        if (process.env.NEXT_PUBLIC_ZABBOT_MY_POINTS_V1_ENABLED !== "true") updateLeaderboard({
          formData: {
            scoreToAdd: 0,
            quizCompleted: true,
            quizCorrect: false,
          },
        });
      }
    },
    [ready, scope, scopeToken, updateLeaderboard, QUIZ_RESULTS_KEY],
  );

  const completeQuizPhase = useCallback(() => {
    if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
    setCurrentStep("completed");
    saveProgress(currentContentIndex, currentQuizIndex, "completed");
    completeLesson();
  }, [currentContentIndex, currentQuizIndex, saveProgress]);

  const markContentComplete = useCallback(() => {
    nextContent();
  }, [nextContent]);

  const completeLesson = useCallback(async () => {
    if (!ready || (activeScope.current !== scope || activeToken.current !== scopeToken)) return;
    setCurrentStep("completed");

    if (courseScope === scope && userCourse && ownsStoredCourse(userCourse, learnerId, courseId)) {
      const completedUserCourse = {
        ...userCourse,
        isCompleted: true,
        progress: 100,
        lastAccessed: new Date(),
      };

      setUserCourse(completedUserCourse);
      localStorage.setItem(
        USER_COURSE_KEY,
        JSON.stringify(completedUserCourse),
      );
      localStorage.removeItem(LESSON_PROGRESS_KEY);
      // Clear quiz results after lesson completion


      saveProgress(
        contents.length - 1,
        quizzes.length - 1,
        "lesson-completed",
        quizzes.length > 0
          ? quizzes[quizzes.length - 1].id
          : contents[contents.length - 1].id,
        true,
      );
    }
  }, [
    ready, scope, scopeToken, courseScope, learnerId, courseId,
    userCourse,
    saveProgress,
    contents,
    quizzes,
    LESSON_PROGRESS_KEY,
    USER_COURSE_KEY,
  ]);

  const navigateToCompletion = useCallback(async () => {
    if (!ready || activeScope.current !== scope || activeToken.current !== scopeToken) return;
    router.push(stepHref(courseId, lessonId, "completed"));
  }, [router, courseId, lessonId, ready, scope, scopeToken]);

  // Auto-save progress when content or quiz changes
  useEffect(() => {
    if (!ready || (activeScope.current !== scope || activeToken.current !== scopeToken)) return;
    if (
      currentStep === "content" &&
      contents.length > 0 &&
      currentContentIndex >= 0
    ) {
      const currentContent = contents[currentContentIndex];
      if (currentContent) {
        saveProgress(
          currentContentIndex,
          currentQuizIndex,
          "content",
          currentContent.id,
          false,
          true,
        );
      }
    } else if (
      currentStep === "quiz" &&
      quizzes.length > 0 &&
      currentQuizIndex >= 0
    ) {
      saveProgress(currentContentIndex, currentQuizIndex, "quiz", undefined, false, true);
    }
  }, [
    ready, scope, scopeToken,
    currentContentIndex,
    currentQuizIndex,
    currentStep,
    contents,
    quizzes,
    saveProgress,
  ]);

  // Calculated values
  const currentContent =
    currentContentIndex >= 0 ? contents[currentContentIndex] || null : null;
  const currentQuiz =
    currentQuizIndex >= 0 ? quizzes[currentQuizIndex] || null : null;

  const totalItems = contents.length + quizzes.length;
  const completedContentItems = Math.max(
    0,
    currentContentIndex + (currentStep === "content" ? 1 : 0),
  );
  const completedQuizItems = Math.max(
    0,
    currentQuizIndex + (currentStep === "quiz" ? 1 : 0),
  );
  const progressPercentage =
    totalItems > 0
      ? Math.round(
        ((completedContentItems + completedQuizItems) / totalItems) * 100,
      )
      : 0;

  useEffect(() => {
    if (quizzes.length > 0) {
      const quizProgress = Math.round(
        (quizResults.filter((r) => r.isCorrect).length / quizzes.length) * 100,
      );
      setQuizSuccessPercentage(quizProgress);
    } else {
      setQuizSuccessPercentage(0);
    }
  }, [quizResults, quizzes])

  const isFirstContent = currentContentIndex === 0;
  const isLastContent = currentContentIndex === contents.length - 1;
  const isFirstQuiz = currentQuizIndex === 0;
  const isLastQuiz = currentQuizIndex === quizzes.length - 1;

  const value: LessonContextType = {
    lesson: ready ? lesson : null,
    contents: ready ? contents : [],
    lessonQuizzes: ready ? lessonQuizzes : [],
    currentContentIndex: ready ? currentContentIndex : -1,
    currentContent: ready ? currentContent : null,
    userCourse: ready && courseScope === scope ? userCourse : null,
    isLoading: !!lessonId && (!scope || (!ready && failedScope !== scope) || isLoading),

    // Quiz-related state
    quizzes: ready ? quizzes : [],
    currentQuizIndex: ready ? currentQuizIndex : -1,
    currentQuiz: ready ? currentQuiz : null,
    currentStep: ready ? currentStep : "intro",
    quizResults: ready ? quizResults : [],

    // Content actions
    startLesson,
    nextContent,
    previousContent,
    goToContent,
    markContentComplete,
    completeLesson,
    navigateToCompletion,

    // Quiz actions
    nextQuiz,
    previousQuiz,
    goToQuiz,
    startQuizPhase,
    submitQuizAnswer,
    completeQuizPhase,

    // Progress
    progressPercentage: ready ? progressPercentage : 0,
    isFirstContent: ready && isFirstContent,
    isLastContent: ready && isLastContent,
    isFirstQuiz: ready && isFirstQuiz,
    isLastQuiz: ready && isLastQuiz,
    totalScore: ready ? totalScore : 0,
    currentLessonScore: ready ? currentLessonScore : 0,
    quizSuccessPercentage: ready ? quizSuccessPercentage : 0,
  };

  useEffect(() => {
    if (!ready || !hasProgressInteraction || courseScope !== scope || !languageId || !USER_COURSE_KEY) return;
    const syncCourse = () => {
      if ((activeScope.current !== scope || activeToken.current !== scopeToken)) return;
      const storedUserCourse = localStorage.getItem(USER_COURSE_KEY);
      const parsed = parseStoredJson(storedUserCourse) as UserCourse | null;
      if (parsed && ownsStoredCourse(parsed, learnerId, courseId) && parsed.lastLessonId === lessonId && currentStep !== "intro") {
        const currentContent =
          currentContentIndex >= 0
            ? contents[currentContentIndex] || null
            : null;
        const currentQuiz =
          currentQuizIndex >= 0 ? quizzes[currentQuizIndex] || null : null;

        const totalItems = contents.length + quizzes.length;
        const completedContentItems = Math.max(
          0,
          currentContentIndex + (currentStep === "content" ? 1 : 0),
        );
        const completedQuizItems = Math.max(
          0,
          currentQuizIndex + (currentStep === "quiz" ? 1 : 0),
        );
        const progressPercentage =
          totalItems > 0
            ? Math.round(
              ((completedContentItems + completedQuizItems) / totalItems) *
              100,
            )
            : 0;
        userCourseUpdate({
          languageId: userDetails.languageId,
          courseId,
          updateData: {
            ...parsed,
            lastLessonId: parsed.lastLessonId || lessonId || null,
            lastContentId:
              parsed.lastContentId || contents[currentContentIndex]?.id || null,
            progress: progressPercentage,
            isCompleted: parsed?.progress >= 100 || progressPercentage >= 100,
          },
        });
      }
    };

    syncCourse();
    const interval = setInterval(syncCourse, 60 * 60 * 1000);
    window.addEventListener("focus", syncCourse);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", syncCourse);
    };
  }, [
    ready, scope, scopeToken, courseScope, learnerId, languageId, USER_COURSE_KEY, hasProgressInteraction,
    userCourseUpdate,
    userDetails.languageId,
    courseId,
    contents,
    quizzes,
    currentContentIndex,
    currentQuizIndex,
    currentStep,
    lessonId,
  ]);

  return (
    <LessonContext.Provider value={value}>{children}</LessonContext.Provider>
  );
};

