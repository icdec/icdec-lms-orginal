import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import {
  ArrowLeft,
  Save,
  PlusCircle,
  Trash2,
  GripVertical,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  useGetCourse,
  useCreateCourse,
  useUpdateCourse,
  useListCategories,
  useListLessons,
  useCreateLesson,
  useUpdateLesson,
  useDeleteLesson,
  getGetMyCoursesMineQueryKey,
  getListCategoriesQueryKey,
  getListCoursesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@clerk/react";

interface LessonFormData {
  id?: string;
  title: string;
  description: string;
  youtubeUrl: string;
  videoMode: "upload" | "url";
  videoName?: string;
  materialUrl?: string;
  materialName?: string;
  duration: number;
  order: number;
  isFree: boolean;
  isNew?: boolean;
}

export default function AdminCourseForm() {
  const { id } = useParams<{ id?: string }>();
  const [location, navigate] = useLocation();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isEdit = !!id;
  const basePath = location.startsWith("/instructor")
    ? "/instructor"
    : "/admin";
  const isInstructorPath = basePath === "/instructor";
  const userDisplayName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() ||
    user?.emailAddresses?.[0]?.emailAddress ||
    "";

  const { data: course } = useGetCourse(id!, {
    query: { queryKey: [`/api/courses/${id}`], enabled: isEdit },
  });
  const { data: existingLessons } = useListLessons(id!, {
    query: { queryKey: [`/api/courses/${id}/lessons`], enabled: isEdit },
  });
  const { data: categories } = useListCategories();

  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const addLesson = useCreateLesson();
  const updateLesson = useUpdateLesson();
  const deleteLesson = useDeleteLesson();

  const [form, setForm] = useState({
    title: "",
    description: "",
    shortDescription: "",
    thumbnail: "",
    category: "Web Development",
    level: "beginner" as "beginner" | "intermediate" | "advanced",
    price: 0,
    isFree: true,
    language: "English",
    instructor: "",
    tags: "",
    isPublished: false,
  });

  const [priceRaw, setPriceRaw] = useState("0");
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [renamingCategoryName, setRenamingCategoryName] = useState("");
  const [categoryBusy, setCategoryBusy] = useState(false);

  const uploadThumbnail = async (file: File) => {
    setUploadingThumbnail(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/uploads/thumbnail", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || "Upload failed");
      setForm((prev) => ({ ...prev, thumbnail: payload.url }));
      toast({ title: "Thumbnail uploaded", description: file.name });
    } catch (err: any) {
      toast({
        title: "Thumbnail upload failed",
        description: err?.message || "Failed to upload thumbnail",
        variant: "destructive",
      });
    } finally {
      setUploadingThumbnail(false);
    }
  };

  const [lessons, setLessons] = useState<LessonFormData[]>([]);
  const [uploadingLessons, setUploadingLessons] = useState<
    Record<number, boolean>
  >({});
  const [uploadingVideos, setUploadingVideos] = useState<
    Record<number, boolean>
  >({});
  const [deletingVideos, setDeletingVideos] = useState<Record<number, boolean>>(
    {},
  );
  const [deletingLessons, setDeletingLessons] = useState<
    Record<number, boolean>
  >({});

  const selectedCategory = (categories || []).find(
    (c) => c.name === form.category,
  );

  const refreshCategories = () => {
    queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
  };

  const createCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;

    setCategoryBusy(true);
    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to create category");
      }

      setForm((prev) => ({ ...prev, category: payload.name || name }));
      setNewCategoryName("");
      setRenamingCategoryName(payload.name || name);
      refreshCategories();
      toast({ title: "Category created", description: payload.name || name });
    } catch (err: any) {
      toast({
        title: "Create category failed",
        description: err?.message || "Failed to create category",
        variant: "destructive",
      });
    } finally {
      setCategoryBusy(false);
    }
  };

  const renameCategory = async () => {
    const id = selectedCategory?.id;
    const name = renamingCategoryName.trim();
    if (!id || !name) return;

    setCategoryBusy(true);
    try {
      const response = await fetch(`/api/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to update category");
      }

      setForm((prev) => ({ ...prev, category: payload.name || name }));
      refreshCategories();
      toast({ title: "Category updated", description: payload.name || name });
    } catch (err: any) {
      toast({
        title: "Update category failed",
        description: err?.message || "Failed to update category",
        variant: "destructive",
      });
    } finally {
      setCategoryBusy(false);
    }
  };

  const deleteCategory = async () => {
    if (!selectedCategory) return;
    if (!confirm(`Delete category \"${selectedCategory.name}\"?`)) return;

    setCategoryBusy(true);
    try {
      const response = await fetch(`/api/categories/${selectedCategory.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to delete category");
      }

      const fallback = categories?.find(
        (c) => c.name !== selectedCategory.name,
      );
      setForm((prev) => ({ ...prev, category: fallback?.name || "" }));
      setRenamingCategoryName("");
      refreshCategories();
      toast({ title: "Category deleted", description: selectedCategory.name });
    } catch (err: any) {
      toast({
        title: "Delete category failed",
        description: err?.message || "Failed to delete category",
        variant: "destructive",
      });
    } finally {
      setCategoryBusy(false);
    }
  };

  const getMaterialNameFromUrl = (url?: string | null): string | undefined => {
    if (!url) return undefined;
    try {
      const fileName = decodeURIComponent(
        new URL(url).pathname.split("/").pop() || "",
      );
      return fileName || undefined;
    } catch {
      return undefined;
    }
  };

  const extractYoutubeId = (url?: string | null): string | undefined => {
    if (!url) return undefined;
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();

      if (host.includes("youtu.be")) {
        const fromPath = parsed.pathname.replace(/^\/+/, "").split("/")[0];
        return fromPath || undefined;
      }

      if (host.includes("youtube.com")) {
        const fromQuery = parsed.searchParams.get("v");
        if (fromQuery) return fromQuery;

        const parts = parsed.pathname.split("/").filter(Boolean);
        const embedIndex = parts.findIndex((part) => part === "embed");
        if (embedIndex >= 0 && parts[embedIndex + 1]) {
          return parts[embedIndex + 1];
        }
      }
      return undefined;
    } catch {
      return undefined;
    }
  };

  const resolveYoutubeVideoName = async (
    url?: string,
  ): Promise<string | undefined> => {
    if (!url) return undefined;

    try {
      const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
      const response = await fetch(endpoint);
      if (response.ok) {
        const payload = await response.json();
        if (payload?.title && typeof payload.title === "string") {
          return payload.title;
        }
      }
    } catch {
      // Ignore network/oEmbed failures and fall back to deterministic name.
    }

    const id = extractYoutubeId(url);
    return id ? `YouTube video (${id})` : "Uploaded video";
  };

  useEffect(() => {
    if (course) {
      setForm({
        title: course.title || "",
        description: course.description || "",
        shortDescription: course.shortDescription || "",
        thumbnail: course.thumbnail || "",
        category: course.category || "Web Development",
        level: (course.level as any) || "beginner",
        price: course.price || 0,
        isFree: course.isFree || false,
        language: course.language || "English",
        instructor: course.instructor || "",
        tags: (course.tags || []).join(", "),
        isPublished: course.isPublished || false,
      });
      setPriceRaw(String(course.price || 0));
    }
  }, [course?.id]);

  useEffect(() => {
    if (!form.category && categories && categories.length > 0) {
      setForm((prev) => ({ ...prev, category: categories[0].name }));
    }
  }, [categories, form.category]);

  useEffect(() => {
    if (existingLessons) {
      setLessons(
        existingLessons.map((l) => ({
          id: l.id,
          title: l.title,
          description: l.description,
          youtubeUrl: l.youtubeUrl,
          videoMode: "url" as const,
          videoName: undefined,
          materialUrl: l.materialUrl || undefined,
          materialName: getMaterialNameFromUrl(l.materialUrl),
          duration: l.duration,
          order: l.order,
          isFree: l.isFree,
        })),
      );
    }
  }, [existingLessons]);

  useEffect(() => {
    let cancelled = false;

    const targets = lessons
      .map((lesson, idx) => ({ lesson, idx }))
      .filter(({ lesson }) => lesson.youtubeUrl && !lesson.videoName);

    if (targets.length === 0) {
      return;
    }

    const hydrateVideoNames = async () => {
      const resolved = await Promise.all(
        targets.map(async ({ lesson, idx }) => ({
          idx,
          videoName: await resolveYoutubeVideoName(lesson.youtubeUrl),
        })),
      );

      if (cancelled) {
        return;
      }

      setLessons((prev) => {
        const updates = new Map(
          resolved
            .filter((entry) => !!entry.videoName)
            .map((entry) => [entry.idx, entry.videoName as string]),
        );

        if (updates.size === 0) return prev;

        return prev.map((lesson, idx) =>
          updates.has(idx)
            ? { ...lesson, videoName: updates.get(idx) }
            : lesson,
        );
      });
    };

    void hydrateVideoNames();

    return () => {
      cancelled = true;
    };
  }, [lessons]);

  useEffect(() => {
    if (
      isInstructorPath &&
      !isEdit &&
      userDisplayName &&
      !form.instructor.trim()
    ) {
      setForm((prev) => ({ ...prev, instructor: userDisplayName }));
    }
  }, [isInstructorPath, isEdit, userDisplayName, form.instructor]);

  useEffect(() => {
    if (selectedCategory?.name) {
      setRenamingCategoryName(selectedCategory.name);
    } else {
      setRenamingCategoryName("");
    }
  }, [selectedCategory?.id, selectedCategory?.name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const missingVideoLesson = lessons.find((lesson) => !lesson.youtubeUrl);
    if (missingVideoLesson) {
      toast({
        title: "Lesson video is required",
        description: `Upload a video for lesson: ${missingVideoLesson.title || "Untitled lesson"}`,
        variant: "destructive",
      });
      return;
    }

    const payload = {
      ...form,
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      price: Number(form.price),
    };

    try {
      let courseId = id;
      if (isEdit) {
        await updateCourse.mutateAsync({ id: id!, data: payload });
      } else {
        const newCourse = await createCourse.mutateAsync({ data: payload });
        courseId = newCourse.id;
      }

      for (const lesson of lessons) {
        if (lesson.isNew && courseId) {
          await addLesson.mutateAsync({
            courseId,
            data: {
              title: lesson.title,
              description: lesson.description,
              youtubeUrl: lesson.youtubeUrl,
              materialUrl: lesson.materialUrl,
              duration: lesson.duration,
              order: lesson.order,
              isFree: lesson.isFree,
            },
          });
        } else if (lesson.id && !lesson.isNew) {
          await updateLesson.mutateAsync({
            courseId: courseId!,
            lessonId: lesson.id,
            data: {
              title: lesson.title,
              description: lesson.description,
              youtubeUrl: lesson.youtubeUrl,
              materialUrl: lesson.materialUrl,
              duration: lesson.duration,
              order: lesson.order,
              isFree: lesson.isFree,
            },
          });
        }
      }

      queryClient.invalidateQueries({
        queryKey: getGetMyCoursesMineQueryKey(),
      });
      queryClient.invalidateQueries({ queryKey: getListCoursesQueryKey() });
      toast({
        title: isEdit ? "Course updated" : "Course created",
        description: form.title,
      });
      navigate(`${basePath}/courses`);
    } catch (err: any) {
      const apiMessage =
        err?.data?.error ||
        err?.data?.message ||
        err?.message ||
        "Failed to save course";
      toast({
        title: "Error",
        description: apiMessage,
        variant: "destructive",
      });
    }
  };

  const addNewLesson = () => {
    setLessons((prev) => [
      ...prev,
      {
        title: "",
        description: "",
        youtubeUrl: "",
        videoMode: "upload",
        videoName: "",
        materialUrl: "",
        duration: 0,
        order: prev.length + 1,
        isFree: false,
        isNew: true,
      },
    ]);
  };

  const updateLessonField = (idx: number, field: string, value: any) => {
    setLessons((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, [field]: value } : l)),
    );
  };

  const uploadLessonMaterial = async (idx: number, file: File) => {
    setUploadingLessons((prev) => ({ ...prev, [idx]: true }));
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/uploads/lesson-material", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to upload file");
      }

      updateLessonField(idx, "materialUrl", payload.url);
      updateLessonField(idx, "materialName", file.name);
      toast({
        title: "Material uploaded",
        description: file.name,
      });
    } catch (err: any) {
      toast({
        title: "Upload failed",
        description: err?.message || "Failed to upload lesson material",
        variant: "destructive",
      });
    } finally {
      setUploadingLessons((prev) => ({ ...prev, [idx]: false }));
    }
  };

  const uploadLessonVideo = async (idx: number, file: File) => {
    setUploadingVideos((prev) => ({ ...prev, [idx]: true }));
    try {
      const lesson = lessons[idx];
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", lesson?.title || file.name);
      formData.append("description", lesson?.description || "");

      const response = await fetch("/api/uploads/lesson-video", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = [payload?.error, payload?.details]
          .filter(Boolean)
          .join(" - ");
        throw new Error(message || "Failed to upload lesson video");
      }

      updateLessonField(idx, "youtubeUrl", payload.youtubeUrl || "");
      updateLessonField(idx, "videoMode", "upload");
      updateLessonField(idx, "videoName", payload.title || file.name);
      toast({
        title: "Video uploaded to YouTube",
        description: file.name,
      });
    } catch (err: any) {
      toast({
        title: "Video upload failed",
        description: err?.message || "Failed to upload video to YouTube",
        variant: "destructive",
      });
    } finally {
      setUploadingVideos((prev) => ({ ...prev, [idx]: false }));
    }
  };

  const deleteLessonVideo = async (idx: number) => {
    const lesson = lessons[idx];
    if (!lesson?.youtubeUrl) return;

    setDeletingVideos((prev) => ({ ...prev, [idx]: true }));
    try {
      const response = await fetch("/api/uploads/lesson-video", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: lesson.youtubeUrl }),
        credentials: "include",
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = [payload?.error, payload?.details]
          .filter(Boolean)
          .join(" - ");
        throw new Error(message || "Failed to delete lesson video");
      }

      updateLessonField(idx, "youtubeUrl", "");
      updateLessonField(idx, "videoName", "");
      toast({
        title: "Video deleted",
        description: lesson.title || "Lesson video",
      });
    } catch (err: any) {
      toast({
        title: "Delete failed",
        description: err?.message || "Failed to delete lesson video",
        variant: "destructive",
      });
    } finally {
      setDeletingVideos((prev) => ({ ...prev, [idx]: false }));
    }
  };

  const deleteLessonMaterial = async (idx: number) => {
    const lesson = lessons[idx];
    if (!lesson?.materialUrl) return;

    setDeletingLessons((prev) => ({ ...prev, [idx]: true }));
    try {
      const response = await fetch("/api/uploads/lesson-material", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: lesson.materialUrl }),
        credentials: "include",
      });

      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload?.error || "Failed to delete lesson material");
      }

      if (lesson.id && !lesson.isNew && id) {
        await updateLesson.mutateAsync({
          courseId: id,
          lessonId: lesson.id,
          data: {
            materialUrl: null,
          },
        });
      }

      updateLessonField(idx, "materialUrl", "");
      updateLessonField(idx, "materialName", "");
      toast({
        title: "Material deleted",
        description: lesson.title,
      });
    } catch (err: any) {
      toast({
        title: "Delete failed",
        description: err?.message || "Failed to delete lesson material",
        variant: "destructive",
      });
    } finally {
      setDeletingLessons((prev) => ({ ...prev, [idx]: false }));
    }
  };

  const removeLesson = async (idx: number) => {
    const lesson = lessons[idx];
    if (lesson.id && !lesson.isNew && id) {
      if (!confirm("Delete this lesson?")) return;
      await deleteLesson.mutateAsync({ courseId: id, lessonId: lesson.id });
    }
    setLessons((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar />

      <div className='mx-auto max-w-4xl px-4 py-8 sm:px-6'>
        <div className='flex items-center gap-3 mb-6'>
          <button
            onClick={() => navigate(`${basePath}/courses`)}
            className='text-gray-500 hover:text-gray-700'>
            <ArrowLeft className='h-5 w-5' />
          </button>
          <h1 className='text-2xl font-bold text-gray-900'>
            {isEdit ? "Edit Course" : "New Course"}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className='space-y-6'>
          <div className='bg-white rounded-xl border border-gray-200 p-6 space-y-5'>
            <h2 className='text-lg font-semibold text-gray-900 border-b pb-3'>
              Course Details
            </h2>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-5'>
              <div className='sm:col-span-2'>
                <Label htmlFor='title'>Title *</Label>
                <Input
                  id='title'
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  className='mt-1'
                  placeholder='Course title...'
                />
              </div>
              <div className='sm:col-span-2'>
                <Label htmlFor='shortDesc'>Short Description *</Label>
                <Input
                  id='shortDesc'
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm({ ...form, shortDescription: e.target.value })
                  }
                  required
                  className='mt-1'
                  placeholder='One-line summary...'
                />
              </div>
              <div className='sm:col-span-2'>
                <Label htmlFor='desc'>Full Description *</Label>
                <Textarea
                  id='desc'
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  required
                  rows={4}
                  className='mt-1'
                  placeholder='Detailed course description...'
                />
              </div>
              <div>
                <Label htmlFor='instructor'>Instructor *</Label>
                <Input
                  id='instructor'
                  value={form.instructor}
                  onChange={(e) =>
                    setForm({ ...form, instructor: e.target.value })
                  }
                  required
                  className='mt-1'
                  readOnly={isInstructorPath}
                />
              </div>
              <div>
                <Label htmlFor='category'>Category</Label>
                <select
                  id='category'
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className='mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-violet-500'>
                  {(categories || []).map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {!isInstructorPath && (
                  <div className='mt-2 space-y-2 rounded-lg border border-gray-200 p-3'>
                    <p className='text-xs font-medium text-gray-600'>
                      Manage categories (Admin)
                    </p>
                    <div className='flex gap-2'>
                      <Input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder='New category name'
                        className='h-8 text-sm'
                        disabled={categoryBusy}
                      />
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        disabled={categoryBusy || !newCategoryName.trim()}
                        onClick={() => void createCategory()}>
                        Add
                      </Button>
                    </div>
                    <div className='flex gap-2'>
                      <Input
                        value={renamingCategoryName}
                        onChange={(e) =>
                          setRenamingCategoryName(e.target.value)
                        }
                        placeholder='Rename selected category'
                        className='h-8 text-sm'
                        disabled={categoryBusy || !selectedCategory}
                      />
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        disabled={
                          categoryBusy ||
                          !selectedCategory ||
                          !renamingCategoryName.trim() ||
                          renamingCategoryName.trim() === selectedCategory.name
                        }
                        onClick={() => void renameCategory()}>
                        Rename
                      </Button>
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        className='text-red-600 border-red-200 hover:bg-red-50'
                        disabled={categoryBusy || !selectedCategory}
                        onClick={() => void deleteCategory()}>
                        Delete
                      </Button>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor='level'>Level</Label>
                <select
                  id='level'
                  value={form.level}
                  onChange={(e) =>
                    setForm({ ...form, level: e.target.value as any })
                  }
                  className='mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-violet-500'>
                  <option value='beginner'>Beginner</option>
                  <option value='intermediate'>Intermediate</option>
                  <option value='advanced'>Advanced</option>
                </select>
              </div>
              <div>
                <Label htmlFor='language'>Language</Label>
                <Input
                  id='language'
                  value={form.language}
                  onChange={(e) =>
                    setForm({ ...form, language: e.target.value })
                  }
                  className='mt-1'
                />
              </div>
              <div>
                <Label htmlFor='thumbnail'>Thumbnail</Label>
                <div className='mt-1 space-y-2'>
                  {form.thumbnail && (
                    <div className='relative w-full max-w-xs'>
                      <img
                        src={form.thumbnail}
                        alt='Thumbnail preview'
                        className='rounded-md border object-cover w-full max-h-40'
                      />
                      <button
                        type='button'
                        onClick={() => setForm({ ...form, thumbnail: "" })}
                        className='absolute top-1 right-1 bg-black/60 text-white text-xs px-2 py-0.5 rounded hover:bg-black/80'>
                        Remove
                      </button>
                    </div>
                  )}
                  {!form.thumbnail && (
                    <Input
                      id='thumbnail'
                      type='file'
                      accept='image/*'
                      disabled={uploadingThumbnail}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        void uploadThumbnail(file);
                        e.currentTarget.value = "";
                      }}
                    />
                  )}
                  {uploadingThumbnail && (
                    <p className='text-xs text-gray-500'>Uploading...</p>
                  )}
                </div>
              </div>
              <div>
                <Label htmlFor='tags'>Tags (comma-separated)</Label>
                <Input
                  id='tags'
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  className='mt-1'
                  placeholder='react, javascript, frontend'
                />
              </div>
              <div>
                <Label htmlFor='price'>Price (Rp.)</Label>
                <Input
                  id='price'
                  type='number'
                  min='0'
                  step='0.01'
                  value={priceRaw}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setPriceRaw(raw);
                    const price = parseFloat(raw) || 0;
                    const isFree = raw === "" ? false : price === 0;
                    setForm({ ...form, price, isFree });
                  }}
                  onBlur={() => setPriceRaw(String(form.price))}
                  className='mt-1'
                />
              </div>
            </div>

            <div className='flex items-center gap-6'>
              <div className='flex items-center gap-2'>
                <Switch
                  id='isFree'
                  checked={form.isFree}
                  onCheckedChange={(v) => {
                    setForm({ ...form, isFree: v, price: v ? 0 : form.price });
                    if (v) setPriceRaw("0");
                  }}
                />
                <Label htmlFor='isFree'>Free course</Label>
              </div>
              <div className='flex items-center gap-2'>
                <Switch
                  id='isPublished'
                  checked={form.isPublished}
                  onCheckedChange={(v) => setForm({ ...form, isPublished: v })}
                />
                <Label htmlFor='isPublished'>Published</Label>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-xl border border-gray-200 p-6'>
            <div className='flex items-center justify-between mb-5 border-b pb-3'>
              <h2 className='text-lg font-semibold text-gray-900'>
                Lessons ({lessons.length})
              </h2>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={addNewLesson}>
                <PlusCircle className='h-4 w-4 mr-1' /> Add Lesson
              </Button>
            </div>

            <div className='space-y-4'>
              {lessons.map((lesson, idx) => (
                <div
                  key={idx}
                  className='border border-gray-200 rounded-xl p-4 relative'>
                  <div className='flex items-center justify-between mb-3'>
                    <div className='flex items-center gap-2'>
                      <GripVertical className='h-4 w-4 text-gray-400' />
                      <span className='text-sm font-semibold text-gray-600'>
                        Lesson {idx + 1}
                      </span>
                    </div>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='text-red-500 h-7 w-7 p-0'
                      onClick={() => removeLesson(idx)}>
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                    <div className='sm:col-span-2'>
                      <Label className='text-xs'>Title *</Label>
                      <Input
                        value={lesson.title}
                        onChange={(e) =>
                          updateLessonField(idx, "title", e.target.value)
                        }
                        className='mt-1 text-sm'
                        placeholder='Lesson title...'
                      />
                    </div>
                    <div className='sm:col-span-2'>
                      <Label className='text-xs'>Description</Label>
                      <Textarea
                        value={lesson.description}
                        onChange={(e) =>
                          updateLessonField(idx, "description", e.target.value)
                        }
                        rows={2}
                        className='mt-1 text-sm'
                      />
                    </div>
                    <div>
                      <Label className='text-xs'>
                        {lesson.videoMode === "upload"
                          ? lesson.youtubeUrl
                            ? "Uploaded Video"
                            : "Lesson Video *"
                          : "YouTube URL *"}
                      </Label>
                      <div className='mt-1 mb-2 flex items-center gap-2'>
                        <Button
                          type='button'
                          size='sm'
                          variant={
                            lesson.videoMode === "upload"
                              ? "default"
                              : "outline"
                          }
                          className='h-7 px-2 text-xs'
                          onClick={() =>
                            updateLessonField(idx, "videoMode", "upload")
                          }>
                          Upload
                        </Button>
                        <Button
                          type='button'
                          size='sm'
                          variant={
                            lesson.videoMode === "url" ? "default" : "outline"
                          }
                          className='h-7 px-2 text-xs'
                          onClick={() =>
                            updateLessonField(idx, "videoMode", "url")
                          }>
                          Paste URL
                        </Button>
                      </div>

                      {lesson.videoMode === "upload" && lesson.youtubeUrl ? (
                        <div className='mt-1 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700'>
                          {lesson.videoName || "Uploaded video"}
                        </div>
                      ) : lesson.videoMode === "upload" ? (
                        <Input
                          type='file'
                          accept='video/*'
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            void uploadLessonVideo(idx, file);
                            e.currentTarget.value = "";
                          }}
                          className='mt-1 text-sm'
                          disabled={
                            !!uploadingVideos[idx] ||
                            !!deletingVideos[idx] ||
                            !!lesson.youtubeUrl
                          }
                        />
                      ) : (
                        <Input
                          value={lesson.youtubeUrl}
                          onChange={(e) =>
                            updateLessonField(idx, "youtubeUrl", e.target.value)
                          }
                          className='mt-1 text-sm'
                          placeholder='https://youtube.com/watch?v=...'
                          disabled={
                            !!uploadingVideos[idx] || !!deletingVideos[idx]
                          }
                        />
                      )}
                      <div className='mt-1 text-xs text-gray-500 min-h-4'>
                        {uploadingVideos[idx] ? (
                          <span className='inline-flex items-center gap-2'>
                            <span className='h-3.5 w-3.5 rounded-full border-2 border-gray-400 border-t-transparent animate-spin' />
                            Uploading video to YouTube...
                          </span>
                        ) : deletingVideos[idx] ? (
                          <span className='inline-flex items-center gap-2'>
                            <span className='h-3.5 w-3.5 rounded-full border-2 border-gray-400 border-t-transparent animate-spin' />
                            Deleting video...
                          </span>
                        ) : lesson.youtubeUrl ? (
                          <div className='flex items-center gap-3'>
                            <a
                              href={lesson.youtubeUrl}
                              target='_blank'
                              rel='noreferrer'
                              className='text-violet-600 hover:text-violet-700 hover:underline'>
                              View uploaded video
                            </a>
                            {lesson.videoMode === "upload" && (
                              <button
                                type='button'
                                onClick={() => void deleteLessonVideo(idx)}
                                className='text-red-500 hover:text-red-600 hover:underline'>
                                Delete video
                              </button>
                            )}
                          </div>
                        ) : lesson.videoMode === "upload" ? (
                          "Upload lesson video (will be published to configured YouTube account)"
                        ) : (
                          "Paste an existing YouTube URL"
                        )}
                      </div>
                    </div>
                    <div>
                      <Label className='text-xs'>
                        {lesson.materialUrl ? "Materi" : "Material File"}
                      </Label>
                      {lesson.materialUrl ? (
                        <div className='mt-1 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700'>
                          {lesson.materialName || "Uploaded material"}
                        </div>
                      ) : (
                        <Input
                          type='file'
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            void uploadLessonMaterial(idx, file);
                            e.currentTarget.value = "";
                          }}
                          className='mt-1 text-sm'
                          disabled={
                            !!uploadingLessons[idx] ||
                            !!deletingLessons[idx] ||
                            !!lesson.materialUrl
                          }
                        />
                      )}
                      <div className='mt-1 text-xs text-gray-500 min-h-4'>
                        {uploadingLessons[idx] ? (
                          <span className='inline-flex items-center gap-2'>
                            <span className='h-3.5 w-3.5 rounded-full border-2 border-gray-400 border-t-transparent animate-spin' />
                            Uploading...
                          </span>
                        ) : deletingLessons[idx] ? (
                          <span className='inline-flex items-center gap-2'>
                            <span className='h-3.5 w-3.5 rounded-full border-2 border-gray-400 border-t-transparent animate-spin' />
                            Deleting...
                          </span>
                        ) : lesson.materialUrl ? (
                          <div className='flex items-center gap-3'>
                            <a
                              href={lesson.materialUrl}
                              target='_blank'
                              rel='noreferrer'
                              className='text-violet-600 hover:text-violet-700 hover:underline'>
                              Materi
                            </a>
                            <button
                              type='button'
                              onClick={() => void deleteLessonMaterial(idx)}
                              className='text-red-500 hover:text-red-600 hover:underline'>
                              Delete material
                            </button>
                          </div>
                        ) : (
                          "Optional: upload lesson material file"
                        )}
                      </div>
                    </div>
                    <div className='grid grid-cols-2 gap-2'>
                      <div>
                        <Label className='text-xs'>Duration (min)</Label>
                        <Input
                          type='number'
                          min='0'
                          value={lesson.duration}
                          onChange={(e) =>
                            updateLessonField(
                              idx,
                              "duration",
                              parseInt(e.target.value) || 0,
                            )
                          }
                          className='mt-1 text-sm'
                        />
                      </div>
                      <div>
                        <Label className='text-xs'>Order</Label>
                        <Input
                          type='number'
                          min='1'
                          value={lesson.order}
                          onChange={(e) =>
                            updateLessonField(
                              idx,
                              "order",
                              parseInt(e.target.value) || 1,
                            )
                          }
                          className='mt-1 text-sm'
                        />
                      </div>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Switch
                        id={`free-${idx}`}
                        checked={lesson.isFree}
                        onCheckedChange={(v) =>
                          updateLessonField(idx, "isFree", v)
                        }
                      />
                      <Label htmlFor={`free-${idx}`} className='text-xs'>
                        Free preview
                      </Label>
                    </div>
                  </div>
                </div>
              ))}

              {lessons.length === 0 && (
                <div className='text-center py-10 text-gray-400'>
                  <p className='text-sm'>
                    No lessons yet. Click "Add Lesson" to start.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className='flex items-center justify-end gap-3 pb-6'>
            <Button
              type='button'
              variant='outline'
              onClick={() => navigate(`${basePath}/courses`)}>
              Cancel
            </Button>
            <Button
              type='submit'
              className='bg-violet-600 hover:bg-violet-700 text-white'
              disabled={createCourse.isPending || updateCourse.isPending}>
              <Save className='h-4 w-4 mr-2' />
              {isEdit ? "Update Course" : "Create Course"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
