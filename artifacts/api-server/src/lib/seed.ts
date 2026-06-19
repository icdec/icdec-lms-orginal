import { Category, Course, Lesson } from "./models";
import { logger } from "./logger";

export async function seedIfEmpty() {
  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    await Category.insertMany([
      {
        name: "Web Development",
        slug: "web-development",
        icon: "Code2",
        isActive: true,
      },
      {
        name: "Data Science",
        slug: "data-science",
        icon: "BarChart3",
        isActive: true,
      },
      {
        name: "Artificial Intelligence",
        slug: "artificial-intelligence",
        icon: "Cpu",
        isActive: true,
      },
      {
        name: "Cloud Computing",
        slug: "cloud-computing",
        icon: "Cloud",
        isActive: true,
      },
      {
        name: "Programming",
        slug: "programming",
        icon: "Terminal",
        isActive: true,
      },
      {
        name: "Cybersecurity",
        slug: "cybersecurity",
        icon: "Shield",
        isActive: true,
      },
      {
        name: "Mobile Development",
        slug: "mobile-development",
        icon: "Smartphone",
        isActive: true,
      },
      { name: "Design", slug: "design", icon: "Palette", isActive: true },
      { name: "Business", slug: "business", icon: "Briefcase", isActive: true },
    ]);
  }

  const count = await Course.countDocuments();
  if (count > 0) return;

  logger.info("Seeding initial course data...");

  const courses = [
    {
      title: "Complete Web Development Bootcamp",
      description:
        "Master full-stack web development from scratch. This comprehensive course covers HTML, CSS, JavaScript, React, Node.js, and databases. Build real projects and land your first dev job.",
      shortDescription:
        "Master HTML, CSS, JavaScript, React & Node.js from scratch.",
      thumbnail:
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=640&q=80",
      category: "Web Development",
      level: "beginner" as const,
      price: 89.99,
      isFree: false,
      language: "English",
      instructor: "Angela Yu",
      instructorId: "seed-instructor-1",
      tags: ["html", "css", "javascript", "react", "node.js"],
      isPublished: true,
      enrollmentCount: 420714,
      rating: 4.7,
    },
    {
      title: "Machine Learning A-Z: Python & R",
      description:
        "Learn to create Machine Learning Algorithms in Python and R from two Data Science experts. Covers regression, classification, clustering, deep learning, and reinforcement learning with real-world applications.",
      shortDescription:
        "Learn Machine Learning with Python & R from two experts.",
      thumbnail:
        "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=640&q=80",
      category: "Data Science",
      level: "intermediate" as const,
      price: 129.99,
      isFree: false,
      language: "English",
      instructor: "Kirill Eremenko",
      instructorId: "seed-instructor-2",
      tags: ["python", "machine learning", "data science", "r"],
      isPublished: true,
      enrollmentCount: 203607,
      rating: 4.5,
    },
    {
      title: "AWS Certified Solutions Architect",
      description:
        "Pass the AWS Certified Solutions Architect Associate exam with confidence. Learn cloud computing concepts, architecture patterns, and all AWS services tested on the SAA-C03 exam. Includes full practice exam.",
      shortDescription:
        "Pass the AWS SAA-C03 exam. Full practice exam included.",
      thumbnail:
        "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=640&q=80",
      category: "Cloud Computing",
      level: "intermediate" as const,
      price: 129.99,
      isFree: false,
      language: "English",
      instructor: "Stephane Maarek",
      instructorId: "seed-instructor-3",
      tags: ["aws", "cloud", "architecture", "certification"],
      isPublished: true,
      enrollmentCount: 287552,
      rating: 4.7,
    },
    {
      title: "Generative AI for Beginners",
      description:
        "Start your AI journey with this beginner-friendly guide to generative AI. Learn about ChatGPT, prompt engineering, and how to build your own AI-powered applications. No coding experience needed.",
      shortDescription:
        "Start your Generative AI journey — ChatGPT, LLMs, prompt engineering.",
      thumbnail:
        "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=640&q=80",
      category: "Artificial Intelligence",
      level: "beginner" as const,
      price: 27.99,
      isFree: false,
      language: "English",
      instructor: "Aakriti E-Learning",
      instructorId: "seed-instructor-4",
      tags: ["ai", "chatgpt", "prompt engineering", "generative ai"],
      isPublished: true,
      enrollmentCount: 107474,
      rating: 4.6,
    },
    {
      title: "Python Bootcamp: Zero to Hero",
      description:
        "Learn Python like a professional. Start from basics and go all the way to creating your own applications and games. The most comprehensive Python course online.",
      shortDescription: "Master Python from basics to advanced projects.",
      thumbnail:
        "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=640&q=80",
      category: "Programming",
      level: "beginner" as const,
      price: 99.99,
      isFree: false,
      language: "English",
      instructor: "Jose Portilla",
      instructorId: "seed-instructor-5",
      tags: ["python", "programming", "coding", "automation"],
      isPublished: true,
      enrollmentCount: 560095,
      rating: 4.6,
    },
    {
      title: "React - The Complete Guide 2025",
      description:
        "Dive in and learn React from scratch! Learn React, Hooks, Redux, React Router, Next.js, and best practices. Build real applications and master modern React development.",
      shortDescription: "Build modern React apps with Hooks, Redux & Next.js.",
      thumbnail:
        "https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?w=640&q=80",
      category: "Web Development",
      level: "intermediate" as const,
      price: 79.99,
      isFree: false,
      language: "English",
      instructor: "Maximilian Schwarzmuller",
      instructorId: "seed-instructor-6",
      tags: ["react", "javascript", "hooks", "redux", "next.js"],
      isPublished: true,
      enrollmentCount: 185000,
      rating: 4.8,
    },
  ];

  const createdCourses = await Course.insertMany(courses);

  const youtubeVideos = [
    "qz0aGYrrlhU",
    "rfscVS0vtbw",
    "3mtz3bNETgE",
    "dQw4w9WgXcQ",
    "kqtD5dpn9C8",
    "LkMTM2-iB4I",
  ];

  for (let i = 0; i < createdCourses.length; i++) {
    const course = createdCourses[i];
    const yvid = youtubeVideos[i] || "dQw4w9WgXcQ";
    const lessons = [
      {
        courseId: course._id,
        title: "Introduction & Course Overview",
        description:
          "Welcome to the course! In this lesson, we'll cover what you'll learn and set up your development environment.",
        youtubeUrl: `https://www.youtube.com/watch?v=${yvid}`,
        youtubeId: yvid,
        duration: 10,
        order: 1,
        isFree: true,
      },
      {
        courseId: course._id,
        title: "Core Concepts Explained",
        description:
          "Deep dive into the fundamental concepts you need to master before moving forward.",
        youtubeUrl: `https://www.youtube.com/watch?v=${yvid}`,
        youtubeId: yvid,
        duration: 25,
        order: 2,
        isFree: false,
      },
      {
        courseId: course._id,
        title: "Hands-on Project: Build Your First App",
        description:
          "Apply everything you've learned in this practical project. We'll build a real application step by step.",
        youtubeUrl: `https://www.youtube.com/watch?v=${yvid}`,
        youtubeId: yvid,
        duration: 45,
        order: 3,
        isFree: false,
      },
      {
        courseId: course._id,
        title: "Advanced Topics & Best Practices",
        description:
          "Take your skills to the next level with advanced patterns and industry best practices.",
        youtubeUrl: `https://www.youtube.com/watch?v=${yvid}`,
        youtubeId: yvid,
        duration: 35,
        order: 4,
        isFree: false,
      },
    ];
    await Lesson.insertMany(lessons);
  }

  logger.info("Seed data created successfully");
}
