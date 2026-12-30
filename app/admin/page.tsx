/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useEffect, useState } from "react";
import { Plus, Search, Filter } from "lucide-react";
import { Course } from "@/types/interfaces";
import { Level } from "@/types/enums";
import CourseList from "@/components/admin/courses/CourseList";
import ViewCourseModal from "@/components/admin/courses/ViewCourseModal";
import EditCourseModal from "@/components/admin/courses/EditCourseModal";
import { useRouter } from "next/navigation";
import { useLoading } from "@/contexts/LoadingProvider";
import InAppButton from "@/components/InAppButton";
import { useTheme } from "@/contexts/ThemeProvider";
import { useDeleteLessonById, useDeleteQuizById, useGetAllCourses, useGetCourseLessons, useUpdateCourse } from "@/services/generalApi/lessons/mutation";
import { useUser } from "@/contexts/UserContext";
import { DashboardMetricCardSkeleton } from "@/components/skeletonLoaders/DashboardSkeletons";
import { EmptyStateCard } from "@/components/general/EmptyState";
import AddQuizModal from "@/components/admin/courses/AddQuizModal";
import AddLessonModal from "@/components/admin/courses/AddLessonModal";
import FlashcardsListModal from "@/components/admin/flashcards/FlashcardsListModal";
import { Layers, BookOpen } from "lucide-react";

const CourseManagementPage: React.FC = () => {
  const { userDetails } = useUser();

  const [showAddQuizModal, setShowAddQuizModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<any | null>(null);
  const handleOpenAddQuizModal = (quiz?: any) => {
    setEditingQuiz(quiz || null);
    setShowAddQuizModal(true);
  };

  const [showAddLessonModal, setShowAddLessonModal] = useState(false);
  const handleOpenAddLessonModal = () => {
    setShowAddLessonModal(true);
  };

  const [showFlashcardsModal, setShowFlashcardsModal] = useState(false);

  const { mutate: handleDelLesson } = useDeleteLessonById()
  const { data: allCoursesData, isLoading: allCoursesLoading } =
    useGetAllCourses(userDetails?.languageId, true, true);
  const { mutate: handleCourseUpdate } = useUpdateCourse();

  const { mutate: handleDeleteQuizById } = useDeleteQuizById();

  // const apiThumbnails = ["/userDashboard/yoruba/elderly-yoruba-woman.png"];

  const allCoursesWithThumbnails = Array.isArray(allCoursesData?.data)
    ? allCoursesData?.data.map((step: Record<string, any>) => ({
      ...step
    }))
    : [];

  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>(
    allCoursesWithThumbnails || []
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [levelFilter, setLevelFilter] = useState<Level | "">("");
  const [statusFilter, setStatusFilter] = useState<"active" | "inactive" | "">(
    ""
  );

  const { setLoading } = useLoading();

  const { theme } = useTheme();

  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | any>({});

  const { data: selectedCourseLessons } = useGetCourseLessons(
    selectedCourse?.id
  );
  const nextLessonOrderNumber =
    (selectedCourseLessons?.data?.length || 0) + 1;

  // Filter courses based on search and filters
  const filteredCourses = courses?.filter((course: Record<string, any>) => {
    const matchesSearch =
      course?.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course?.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = !levelFilter || course.level === levelFilter;
    const matchesStatus =
      !statusFilter ||
      (statusFilter === "active" && course.isActive) ||
      (statusFilter === "inactive" && !course.isActive);

    return matchesSearch && matchesLevel && matchesStatus;
  });

  useEffect(() => {
    if (!allCoursesLoading && allCoursesWithThumbnails.length > 0) {
      setCourses(allCoursesWithThumbnails);
    }
  }, [allCoursesLoading, allCoursesData?.data]);

  const handleViewCourse = (course: Course) => {
    setSelectedCourse(course);
    setViewModalOpen(true);
  };

  const handleEditCourse = (course: Course) => {
    setSelectedCourse(course);
    setEditModalOpen(true);
  };

  const handleSaveQuiz = () => {
    // setViewModalOpen(true);
    setTimeout(() => {
      setEditModalOpen(true);
    }, 100);
  };

  const handleDeleteCourse = (courseId: string) => {
    setCourses((prev) => prev.filter((course) => course.id !== courseId));
  };

  const handleSaveCourse = (courseData: Course) => {
    handleCourseUpdate({ courseId: courseData.id, updateData: courseData })
    // setCourses((prev) =>
    //   prev.map((course) => (course.id === courseData.id ? courseData : course))
    // );

  };

  const handleSaveLesson = () => {
  };

  const handleLessonCreated = () => {
    setTimeout(() => {
      setEditModalOpen(true);
    }, 100);
  };

  const handleDeleteLesson = (lessonId: string) => {
    handleDelLesson(lessonId);
  };

  const handleDeleteQuiz = (quizId: string) => {
    handleDeleteQuizById(quizId);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setLevelFilter("");
    setStatusFilter("");
  };

  return (
    <div
      className="min-h-screen"
      style={{
        fontFamily: "Lexend",
        backgroundColor: theme === "dark" ? "#012657" : "#dff9fb",
      }}
    >
      <div className="px-[5%] relative w-full mx-auto pt-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div style={{ color: theme === "dark" ? "#D0F7F6" : "#202124" }}>
              <h1 className="text-2xl sm:text-3xl font-bold">Admin Management</h1>
              <p className="mt-2">Manage your language learning journeys</p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-end items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <InAppButton
                onClick={() => { setLoading(true); router.push("/admin/vocabulary"); }}
                background={theme === "dark" ? "#dff9fb" : "#012657"}
                className="!w-full sm:!w-[230px]"
              >
                <div className="flex justify-center items-center" style={{ color: theme === "dark" ? "#012657" : "#dff9fb" }}>
                  <BookOpen size={20} className="mr-2 shrink-0" />
                  Vocabulary Catalogue
                </div>
              </InAppButton>
              <InAppButton
                onClick={() => setShowFlashcardsModal(true)}
                background={theme === "dark" ? "#dff9fb" : "#012657"}
                className="!w-full sm:!w-[230px]"
              >
                <div
                  className="text-white flex justify-center items-center whitespace-nowrap"
                  style={{ color: theme === "dark" ? "#012657" : "#dff9fb" }}
                >
                  <Layers size={20} className="mr-2" />
                  Flash Cards
                </div>
              </InAppButton>
              <InAppButton
                onClick={() => {
                  setLoading(true);
                  router.push("/admin/create-course");
                }}
                background={theme === "dark" ? "#dff9fb" : "#012657"}
                className="!w-full sm:!w-[230px]"
              >
                <div
                  className="text-white flex justify-center items-center whitespace-nowrap"
                  style={{ color: theme === "dark" ? "#012657" : "#dff9fb" }}
                >
                  <Plus size={20} className="mr-2" />
                  Create New Journey
                </div>
              </InAppButton>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white relative z-20 mt-30 rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search
                size={20}
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#012657]"
              />
              <input
                type="text"
                placeholder="Search Journeys..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-[#012657] border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as Level | "")}
              className="w-full px-3 py-2 border text-[#012657] border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Levels</option>
              <option value={Level.BUILDER}>Builder</option>
              <option value={Level.EXPLORER}>Explorer</option>
              <option value={Level.FOUNDATION}>Foundation</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "active" | "inactive" | "")
              }
              className="w-full px-3 py-2 border border-gray-300 text-[#012657] rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <button
              onClick={clearFilters}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-md flex items-center justify-center"
            >
              <Filter size={16} className="mr-2" />
              Clear Filters
            </button>
          </div>
        </div>

        {/* Course List */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          {allCoursesLoading ? (
            <div className="flex gap-[15px] min-w-max">
              {Array.from({ length: 6 }).map((_, index) => (
                <DashboardMetricCardSkeleton key={index} />
              ))}
            </div>
          ) : !allCoursesData?.data || allCoursesData?.data?.length === 0 ? (
            <div className="flex gap-[15px] min-w-max">
              {/* {Array.from({ length: 6 }).map((_, index) => ( */}
              <EmptyStateCard
                title="No data"
                subtitle="No courses yet"
              />
              {/* ))} */}
            </div>
          ) : (
            <CourseList
              courses={filteredCourses}
              onViewCourse={handleViewCourse}
              onEditCourse={handleEditCourse}
              onDeleteCourse={handleDeleteCourse}
            />
          )}
        </div>
      </div>

      {/* View Course Modal */}
      {selectedCourse && (
        <ViewCourseModal
          isOpen={viewModalOpen}
          onClose={() => setViewModalOpen(false)}
          course={selectedCourse}
        />
      )}

      {/* Edit Course Modal */}
      {selectedCourse && (
        <EditCourseModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          course={selectedCourse}
          onSaveCourse={handleSaveCourse}
          onSaveLesson={handleSaveLesson}
          onDeleteLesson={handleDeleteLesson}
          onDeleteQuiz={handleDeleteQuiz}
          onOpenAddQuizModal={handleOpenAddQuizModal}
          onOpenAddLessonModal={handleOpenAddLessonModal}
        />
      )}

      {selectedCourse && (
        <AddLessonModal
          isOpen={showAddLessonModal}
          onClose={() => setShowAddLessonModal(false)}
          courseId={selectedCourse.id}
          languageId={selectedCourse.languageId}
          nextOrderNumber={nextLessonOrderNumber}
          onSaveLesson={handleLessonCreated}
        />
      )}

      {selectedCourse && (
        <AddQuizModal
          isOpen={showAddQuizModal}
          onClose={() => {
            setShowAddQuizModal(false);
            setEditingQuiz(null);
          }}
          courseId={selectedCourse.id}
          languageId={selectedCourse.languageId}
          editingQuiz={editingQuiz}
          onSaveQuiz={() => {
            setEditingQuiz(null);
            handleSaveQuiz();
          }}
        />
      )}
      <FlashcardsListModal
        isOpen={showFlashcardsModal}
        onClose={() => setShowFlashcardsModal(false)}
      />
    </div>
  );
};

export default CourseManagementPage;
