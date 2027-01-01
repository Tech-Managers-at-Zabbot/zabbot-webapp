/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
import FoundationLinksEditor from "@/components/admin/vocabulary/FoundationLinksEditor";
import React, { useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
  GripVertical,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { DashboardMetricCardSkeleton } from "@/components/skeletonLoaders/DashboardSkeletons";
import { EditLessonForm } from "./EditLessonForm";
import { EditContentForm } from "./EditContentForm";
import { AddContentForm } from "./AddContentForm";
import { Lesson } from "@/types/interfaces";
import { ContentSourceType } from "@/types/enums";
import { useAlert } from "next-alert";
import {
  useUpdateLessonById,
  useGetAdminLessonWithContents,
  useReorderLessonContents,
  useUpdateContentById,
  useDeleteContentById,
} from "@/services/generalApi/lessons/mutation";

interface LessonAccordionItemProps {
  lesson: Record<string, any>;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onEditContent: (content: Record<string, any>, lessonId: string) => void;
  onDeleteContent: (contentId: string, lessonId: string) => void;
  onAddContent: (lessonId: string, languageId?: string) => void;
}

const isEditableContent = (content: Record<string, any>) =>
  content.sourceType !== ContentSourceType.EDEDUN &&
  !(content.ededunPhrases && content.ededunPhrases.length > 0);

// The administrator preview is text-only. Parse legacy rich text in an inert
// template; never mount its elements or insert its markup into the live DOM.
function contentPreviewText(value: unknown): string {
  if (typeof value !== "string") return "";
  if (!/<(?:[a-z][\w:-]*\b|\/[a-z]|!--|!doctype)|&(?:#\d+|#x[\da-f]+|[a-z][\da-z]+);/i.test(value)) {
    return value.trim();
  }
  // Lesson contents are fetched only when the administrator expands a lesson
  // in the browser. Do not expose raw markup if rendered without a DOM.
  if (typeof document === "undefined") return "";

  const template = document.createElement("template");
  template.innerHTML = value;
  const ignored = new Set(["SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT", "IFRAME", "OBJECT", "SVG", "MATH"]);
  const blocks = new Set(["ADDRESS", "ARTICLE", "BLOCKQUOTE", "BR", "DD", "DIV", "DL", "DT", "H1", "H2", "H3", "H4", "H5", "H6", "HR", "LI", "OL", "P", "PRE", "SECTION", "TABLE", "TD", "TH", "TR", "UL"]);

  function read(node: Node): string {
    if (node.nodeType === 3) return node.textContent ?? "";
    const tag = node.nodeName.toUpperCase();
    if (ignored.has(tag)) return "";
    const text = Array.from(node.childNodes, read).join("");
    return blocks.has(tag) ? ` ${text} ` : text;
  }

  return read(template.content).replace(/\s+/g, " ").trim();
}

const LessonAccordionItem: React.FC<LessonAccordionItemProps> = ({
  lesson,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  onEditContent,
  onDeleteContent,
  onAddContent,
}) => {
  const {
    data: lessonWithContents,
    isLoading: contentsLoading,
    isError: contentsError,
    isSuccess: contentsLoaded,
    isFetching: contentsFetching,
    refetch: refetchContents,
  } = useGetAdminLessonWithContents(isExpanded ? lesson.id : undefined);

  const contents: Record<string, any>[] = lessonWithContents?.data?.contents || [];
  // Display the saved lesson state, not learner entitlement or content readiness.
  const lessonStatus = lesson.isActive === true ? "ACTIVE" : lesson.isActive === false ? "INACTIVE" : "STATUS UNKNOWN";
  const reorder = useReorderLessonContents();
  const [draft, setDraft] = useState<{ base: string[]; ids: string[] } | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const currentIds = contents.map(content => String(content.id));
  const stale = !!draft && (draft.base.length !== currentIds.length || draft.base.some((id, i) => id !== currentIds[i]));
  const displayedContents = draft && !stale
    ? draft.ids.map(id => contents.find(content => content.id === id)!).filter(Boolean)
    : contents;
  const move = (from: number, to: number) => {
    if (!draft || stale || savingOrder || from < 0 || to < 0 || from >= draft.ids.length || to >= draft.ids.length || from === to) return;
    const ids = [...draft.ids];
    const [id] = ids.splice(from, 1);
    ids.splice(to, 0, id);
    setDraft({ ...draft, ids });
  };
  const saveOrder = async () => {
    if (!draft || stale || savingOrder || contentsFetching) return;
    setSavingOrder(true);
    setOrderError(null);
    try {
      await reorder.mutateAsync({ lessonId: lesson.id, expectedOrder: draft.base, orderedIds: draft.ids });
      setDraft(null);
    } catch {
      setOrderError("Unable to save content order. Refresh and try again.");
      await refetchContents();
    } finally {
      setSavingOrder(false);
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="p-4 bg-gray-50 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
        <div className="flex items-center flex-1 min-w-0 basis-full sm:basis-auto">
          <button type="button" onClick={() => { if (savingOrder) return; setDraft(null); setOrderError(null); onToggleExpand(); }} disabled={savingOrder} className="mr-2">
            {isExpanded ? (
              <ChevronDown
                size={20}
                className="text-gray-500 hover:cursor-pointer"
              />
            ) : (
              <ChevronRight
                size={20}
                className="text-gray-500 hover:cursor-pointer"
              />
            )}
          </button>
          <div className="flex items-center gap-4">
            <div>
              {lesson?.lessonImg && (
                <div>
                  <img
                    src={lesson?.lessonImg}
                    className="w-20 h-20 sm:w-40 sm:h-40 object-cover rounded-md"
                    alt="Lesson Image"
                  />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">
                Lesson {lesson.orderNumber}: {lesson.title}
              </h4>
              <p className="text-sm text-gray-600">{lesson.description}</p>
            </div>
          </div>
        </div>
        <div className="flex w-full sm:w-auto shrink-0 flex-col items-end gap-2">
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${
              lessonStatus === "ACTIVE"
                ? "bg-green-100 text-green-800"
                : lessonStatus === "INACTIVE"
                  ? "bg-gray-200 text-gray-700"
                  : "bg-amber-100 text-amber-800"
            }`}
            aria-label={`Lesson status: ${lessonStatus}`}
          >
            {lessonStatus}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onEdit}
              disabled={!!draft || savingOrder}
              className="px-3 py-1 cursor-pointer hover:text-gray-900 text-sm text-gray-600 rounded"
            >
              <Edit size={14} className="mr-1 inline" />
              Edit
            </button>
            <button
              onClick={onDelete}
              disabled={!!draft || savingOrder}
              className="px-3 py-1 cursor-pointer hover:text-gray-900 text-sm text-gray-600 rounded"
            >
              <Trash2 size={14} className="mr-1 inline" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 border-t border-gray-200 bg-white">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <span className="text-sm font-medium text-gray-700">
                Headline:{" "}
              </span>
              <span className="text-sm text-gray-600">
                {lesson.headLineTag || "Not set"}
              </span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">
                Estimated Time:{" "}
              </span>
              <span className="text-sm text-gray-600">
                {lesson.estimatedDuration
                  ? `${lesson.estimatedDuration} mins`
                  : "Not set"}
              </span>
            </div>
          </div>

          {lesson.objectives && (
            <div className="mb-3">
              <span className="text-sm font-medium text-gray-700 block mb-1">
                Objectives:
              </span>
              <p className="text-sm text-gray-600">{lesson.objectives}</p>
            </div>
          )}

          {lesson.outcomes && (
            <div className="mb-3">
              <span className="text-sm font-medium text-gray-700 block mb-1">
                Outcomes:
              </span>
              <p className="text-sm text-gray-600">{lesson.outcomes}</p>
            </div>
          )}

          <FoundationLinksEditor key={lesson.id} scope="step" id={lesson.id}/>
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">
                Content Items{contentsLoaded ? `: ${contents.length}` : ""}
              </span>
              <div className="flex flex-wrap items-center justify-end gap-3">
                {!draft && contentsLoaded && contents.length > 1 && (
                  <button type="button" disabled={contentsFetching} onClick={() => {
                    setOrderError(null);
                    setDraft({ base: [...currentIds], ids: [...currentIds] });
                  }} className="text-sm text-blue-600 hover:underline disabled:opacity-50">Reorder</button>
                )}
                {draft && (
                  <>
                    <button type="button" onClick={() => { setDraft(null); setOrderError(null); }} disabled={savingOrder} className="text-sm text-gray-600 hover:underline">Cancel</button>
                    <button type="button" onClick={() => void saveOrder()} disabled={stale || savingOrder || contentsFetching || !contentsLoaded || (draft.ids.every((id, i) => id === draft.base[i]) && contents.every(content => typeof content.displayOrder === "number"))} className="rounded bg-blue-600 px-3 py-1 text-sm text-white disabled:opacity-50">{savingOrder ? "Saving…" : "Save Order"}</button>
                  </>
                )}
              <button
                onClick={() => onAddContent(lesson.id, lesson.languageId)}
                disabled={!contentsLoaded || !!draft || savingOrder}
                className="flex items-center text-sm text-blue-600 hover:text-blue-800 hover:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus size={14} className="mr-1 inline" />
                Add Content
              </button>
              </div>
            </div>
            {draft && <p className="text-xs text-gray-600 mb-2">Drag cards or use the arrows, then select Save Order.</p>}
            {(orderError || stale) && <p role="alert" className="text-sm text-red-700 mb-2">{stale ? "Content changed. Cancel and reopen Reorder." : orderError}</p>}
            {contentsLoading ? (
              <p className="text-xs text-gray-500">Loading content...</p>
            ) : contentsError || !contentsLoaded ? (
              <div role="alert" className="text-sm text-red-700">
                <p>Unable to load content items. Please try again.</p>
                <button
                  type="button"
                  disabled={contentsFetching}
                  onClick={() => void refetchContents()}
                  className="mt-1 text-blue-700 underline disabled:opacity-50"
                >
                  {contentsFetching ? "Retrying..." : "Retry"}
                </button>
              </div>
            ) : contents.length === 0 ? (
              <p className="text-xs text-gray-500">
                No content items added yet.
              </p>
            ) : (
              <div className="space-y-2">
                {displayedContents.map((content: Record<string, any>, index: number) => (
                  <div
                    key={content.id || index}
                    onDragOver={event => { if (draft && !stale && !savingOrder) event.preventDefault(); }}
                    onDrop={event => {
                      if (!draft || stale || savingOrder) return;
                      event.preventDefault();
                      move(draft.ids.indexOf(event.dataTransfer.getData("text/plain")), index);
                    }}
                    className="text-xs text-gray-500 bg-gray-50 p-2 rounded flex items-start justify-between gap-2"
                  >
                    {draft && (
                      <div className="flex items-center gap-1 shrink-0">
                        <span draggable={!stale && !savingOrder} onDragStart={event => {
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", String(content.id));
                        }} className="hidden sm:inline-flex cursor-grab" title="Drag to reorder"><GripVertical size={16} /></span>
                        <button type="button" title="Move up" aria-label={`Move item ${index + 1} up`} onClick={() => move(index, index - 1)} disabled={index === 0 || stale || savingOrder} className="p-2 disabled:opacity-30"><ArrowUp size={16} /></button>
                        <button type="button" title="Move down" aria-label={`Move item ${index + 1} down`} onClick={() => move(index, index + 1)} disabled={index === displayedContents.length - 1 || stale || savingOrder} className="p-2 disabled:opacity-30"><ArrowDown size={16} /></button>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-600 break-words">
                        {contentPreviewText(content.customText) ||
                          (content.isGrammarRule
                            ? contentPreviewText(content.grammarTitle)
                            : "")}
                      </p>
                      {content.files && content.files.length > 0 && (
                        <div className="text-gray-500">
                          {content.files.length} media file(s)
                        </div>
                      )}
                      {!isEditableContent(content) && (
                        <div className="text-gray-400 italic">
                          Added via Ededun
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 pr-2">
                      {!draft && isEditableContent(content) && (
                        <button
                          onClick={() => onEditContent(content, lesson.id)}
                          className="flex items-center text-gray-600 hover:text-gray-900 hover:cursor-pointer"
                        >
                          <Edit size={12} className="mr-1 inline" />
                          Edit
                        </button>
                      )}
                      {!draft && isEditableContent(content) && (
                        <button
                          onClick={() => onDeleteContent(content.id, lesson.id)}
                          className="flex items-center text-gray-600 hover:text-red-700 hover:cursor-pointer"
                        >
                          <Trash2 size={12} className="mr-1 inline" />
                          Delete
                        </button>
                      )}

                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface LessonsTabProps {
  lessons: Lesson[];
  isLoading: boolean;
  onSaveLesson: (lessonData: Lesson) => void;
  onDeleteLesson: (lessonId: string) => void;
  onOpenAddLessonModal: () => void;
  onCloseEditModal: () => void;
}

export const LessonsTab: React.FC<LessonsTabProps> = ({
  lessons,
  isLoading,
  onDeleteLesson,
  onOpenAddLessonModal,
  onCloseEditModal,
}) => {
  const [expandedLessons, setExpandedLessons] = useState<Set<string>>(new Set());
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [editingContent, setEditingContent] = useState<Record<string, any> | null>(null);
  const [editingContentLessonId, setEditingContentLessonId] = useState<string | null>(null);
  const [addingContent, setAddingContent] = useState<{
    lessonId: string;
    languageId?: string;
  } | null>(null);

  const { addAlert } = useAlert();
  const { mutate: handleUpdateLessonById } = useUpdateLessonById();
  const { mutate: handleUpdateContentById, isPending: isSavingContent } =
    useUpdateContentById();
  const { mutate: handleDeleteContentById } = useDeleteContentById();

  const toggleLessonExpansion = (lessonId: string) => {
    const newExpanded = new Set(expandedLessons);
    if (newExpanded.has(lessonId)) {
      newExpanded.delete(lessonId);
    } else {
      newExpanded.add(lessonId);
    }
    setExpandedLessons(newExpanded);
  };

  const handleLessonChange = (field: keyof Lesson, value: any) => {
    if (editingLesson) {
      setEditingLesson((prev) => ({ ...prev!, [field]: value }));
    }
  };

  const handleEditLesson = (lesson: Record<string, any> | any) => {
    setEditingLesson({ ...lesson });
  };

  const handleSaveLesson = () => {
    if (editingLesson) {
      const plan = editingLesson.plannedBiteCount;
      if (plan != null && (!Number.isInteger(plan) || plan < 1 || plan > 250)) {
        addAlert("Error", "Planned Bite count must be a whole number between 1 and 250", "error");
        return;
      }
      const { description, estimatedDuration, plannedBiteCount, headLineTag, isActive, objectives, orderNumber, outcomes, title, id } = editingLesson;
      handleUpdateLessonById({
        lessonId: editingLesson.id || '',
        updateData: { description, estimatedDuration, plannedBiteCount, headLineTag, isActive, objectives, orderNumber, outcomes, title, id },
      });
      setEditingLesson(null);
    }
  };

  const handleEditContent = (content: Record<string, any>, lessonId: string) => {
    setEditingContent({ ...content });
    setEditingContentLessonId(lessonId);
  };

  const handleDeleteContent = (contentId: string, lessonId: string) => {
    if (!contentId) return;
    if (
      !window.confirm(
        "Are you sure you want to delete this content item? This cannot be undone."
      )
    ) {
      return;
    }
    handleDeleteContentById(
      { contentId, lessonId },
      {
        onSuccess: () => {
          addAlert("Success", "Content deleted successfully", "success");
        },
        onError: (error: any) => {
          addAlert(
            "Error",
            error?.response?.data?.message ||
            "An error occurred, please try again",
            "error"
          );
        },
      }
    );
  };

  const handleContentChange = (field: string, value: any) => {
    if (editingContent) {
      setEditingContent((prev) => ({ ...prev!, [field]: value }));
    }
  };

  const handleSaveContent = () => {
    if (editingContent && editingContentLessonId) {
      const {
        customText,
        translation,
        contentType,
        proverb,
        grammarTitle,
        grammarSubtitle,
        grammarDescription,
        grammarExamples,
        id,
      } = editingContent;
      handleUpdateContentById(
        {
          contentId: id || "",
          lessonId: editingContentLessonId,
          updateData: {
            customText,
            translation,
            contentType,
            isGrammarRule: contentType === "grammar_rule",
            proverb,
            grammarTitle,
            grammarSubtitle,
            grammarDescription,
            grammarExamples,
          },
        },
        {
          onSuccess: () => {
            addAlert("Success", "Content updated successfully", "success");
            setEditingContent(null);
            setEditingContentLessonId(null);
          },
          onError: (error: any) => {
            addAlert(
              "Error",
              error?.response?.data?.message ||
              "An error occurred, please try again",
              "error"
            );
          },
        }
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">Course Lessons</h3>
        <button
          onClick={() => {
            onOpenAddLessonModal();
            onCloseEditModal();
          }}
          className="px-4 hover:cursor-pointer py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"
        >
          <Plus size={16} className="mr-2" />
          Add Lesson
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-[15px] min-w-max">
          {Array.from({ length: 6 }).map((_, index) => (
            <DashboardMetricCardSkeleton key={index} />
          ))}
        </div>
      ) : lessons.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>No lessons available. Add your first lesson to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {lessons.map((lesson: Record<string, any>) => (
            <LessonAccordionItem
              key={lesson.id}
              lesson={lesson}
              isExpanded={expandedLessons.has(lesson.id!)}
              onToggleExpand={() => toggleLessonExpansion(lesson.id!)}
              onEdit={() => handleEditLesson(lesson)}
              onDelete={() => onDeleteLesson(lesson.id!)}
              onEditContent={handleEditContent}
              onDeleteContent={handleDeleteContent}
              onAddContent={(lessonId, languageId) =>
                setAddingContent({ lessonId, languageId })
              }
            />
          ))}
        </div>
      )}

      {editingLesson && (
        <EditLessonForm
          lesson={editingLesson}
          onLessonChange={handleLessonChange}
          onSave={handleSaveLesson}
          onCancel={() => setEditingLesson(null)}
        />
      )}

      {editingContent && editingContentLessonId && (
        <EditContentForm
          content={editingContent}
          lessonId={editingContentLessonId}
          onContentChange={handleContentChange}
          onSave={handleSaveContent}
          onCancel={() => {
            setEditingContent(null);
            setEditingContentLessonId(null);
          }}
          isSaving={isSavingContent}
        />
      )}

      {addingContent && (
        <AddContentForm
          lessonId={addingContent.lessonId}
          languageId={addingContent.languageId}
          onClose={() => setAddingContent(null)}
        />
      )}
    </div>
  );
};