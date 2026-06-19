import { Router, type IRouter } from "express";
import mongoose from "mongoose";
import { Category, Course, serializeCategory } from "../lib/models";
import { loadDbUser } from "../lib/auth";

const router: IRouter = Router();

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

const requireAdmin = async (req: any, res: any): Promise<boolean> => {
  if (req.dbUser?.role !== "admin") {
    res.status(403).json({ error: "Forbidden: admin only" });
    return false;
  }
  return true;
};

const getCourseCountMap = async (includeDraft = false) => {
  const matchStage = includeDraft ? {} : { isPublished: true };
  const counts = await Course.aggregate([
    { $match: matchStage },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  return new Map<string, number>(counts.map((c) => [String(c._id), c.count]));
};

router.get("/categories", async (_req, res): Promise<void> => {
  const [categories, countMap] = await Promise.all([
    Category.find({ isActive: true }).sort({ name: 1 }),
    getCourseCountMap(false),
  ]);

  const payload = categories.map((category) =>
    serializeCategory(category, countMap.get(category.name) || 0),
  );

  res.json(payload);
});

router.get(
  "/categories/admin",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    if (!(await requireAdmin(req, res))) return;

    const [categories, countMap] = await Promise.all([
      Category.find().sort({ name: 1 }),
      getCourseCountMap(true),
    ]);

    const payload = categories.map((category) =>
      serializeCategory(category, countMap.get(category.name) || 0),
    );

    res.json(payload);
  },
);

router.post("/categories", loadDbUser, async (req: any, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;

  const { name, icon, isActive } = req.body ?? {};
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "Category name is required" });
    return;
  }

  const normalizedName = name.trim();
  const slug = slugify(normalizedName);
  if (!slug) {
    res.status(400).json({ error: "Invalid category name" });
    return;
  }

  const duplicate = await Category.findOne({
    $or: [{ name: normalizedName }, { slug }],
  });
  if (duplicate) {
    res.status(409).json({ error: "Category already exists" });
    return;
  }

  const created = await Category.create({
    name: normalizedName,
    slug,
    icon: typeof icon === "string" && icon.trim() ? icon.trim() : "Folder",
    isActive: typeof isActive === "boolean" ? isActive : true,
  });

  res.status(201).json(serializeCategory(created, 0));
});

router.patch(
  "/categories/:id",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    if (!(await requireAdmin(req, res))) return;

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const category = await Category.findById(id);
    if (!category) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const { name, icon, isActive } = req.body ?? {};
    const updateData: Record<string, unknown> = {};

    if (typeof name === "string" && name.trim()) {
      const normalizedName = name.trim();
      const slug = slugify(normalizedName);
      const duplicate = await Category.findOne({
        _id: { $ne: category._id },
        $or: [{ name: normalizedName }, { slug }],
      });
      if (duplicate) {
        res.status(409).json({ error: "Category already exists" });
        return;
      }
      updateData.name = normalizedName;
      updateData.slug = slug;
    }

    if (typeof icon === "string") {
      updateData.icon = icon.trim() || "Folder";
    }

    if (typeof isActive === "boolean") {
      updateData.isActive = isActive;
    }

    if (Object.keys(updateData).length === 0) {
      res.json(serializeCategory(category, 0));
      return;
    }

    const previousName = category.name;
    const nextName =
      typeof updateData.name === "string"
        ? String(updateData.name)
        : previousName;

    const updated = await Category.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true },
    );

    if (!updated) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    if (nextName !== previousName) {
      await Course.updateMany(
        { category: previousName },
        { $set: { category: nextName } },
      );
    }

    const countMap = await getCourseCountMap(true);
    res.json(serializeCategory(updated, countMap.get(updated.name) || 0));
  },
);

router.delete(
  "/categories/:id",
  loadDbUser,
  async (req: any, res): Promise<void> => {
    if (!(await requireAdmin(req, res))) return;

    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const category = await Category.findById(id);
    if (!category) {
      res.status(404).json({ error: "Category not found" });
      return;
    }

    const usedByCourses = await Course.countDocuments({
      category: category.name,
    });
    if (usedByCourses > 0) {
      res.status(400).json({
        error: "Cannot delete category that is used by existing courses",
      });
      return;
    }

    await Category.findByIdAndDelete(id);
    res.sendStatus(204);
  },
);

export default router;
