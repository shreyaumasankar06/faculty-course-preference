import type { Express } from "express";
import type { Server } from "http";
import { db, pool } from "./db";
import { storage } from "./storage";
import { api, adminCreateUserSchema, adminUpdateUserSchema } from "@shared/routes";
import { z } from "zod";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import cookieParser from "cookie-parser";
import { preferences, courses, deadlines, emailSenders, emailSettings, insertEmailSenderSchema, insertPreviousAllocationSchema } from "@shared/schema";
import { sql, eq, and, inArray } from "drizzle-orm";
import { Parser } from "json2csv";
import { Request, Response } from "express";
import { sendEmail } from "./email";

const JWT_SECRET = process.env.SESSION_SECRET || "your-secret-key";

async function seedDatabase() {
  try {
    const admin = await storage.getUserByEmail("admin@university.edu");
    if (!admin) {
      const passwordHash = await bcrypt.hash("admin123", 10);
      await storage.createUser({
        name: "Super Admin",
        email: "admin@university.edu",
        passwordHash,
        role: "ADMIN"
      });
      console.log("Seeded Admin user");
    }

    const faculty = await storage.getUserByEmail("faculty@university.edu");
    if (!faculty) {
      const passwordHash = await bcrypt.hash("faculty123", 10);
      await storage.createUser({
        name: "Dr. Jane Doe",
        email: "faculty@university.edu",
        passwordHash,
        role: "FACULTY"
      });
      console.log("Seeded Faculty user");
    }

    const programs = await storage.getPrograms();
    if (programs.length === 0) {
      const prog = await storage.createProgram({ name: "Computer Science" });

      const sem = await storage.createSemester({
        programId: prog.id,
        name: "Fall 2026",
        isActive: true,
        odd_or_even: 0
      });

      await storage.createCourse({
        programId: prog.id,
        semesterId: sem.id,
        courseCode: "CS101",
        courseName: "Intro to Programming",
        credits: 4,
        type: "Theory",
        syllabusPath: ""
      });

      await storage.createCourse({
        programId: prog.id,
        semesterId: sem.id,
        courseCode: "CS101L",
        courseName: "Intro to Programming Lab",
        credits: 2,
        type: "Lab",
        syllabusPath: ""
      });

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      await storage.createDeadline({
        deadlineTimestamp: tomorrow,
        isLocked: false,
        name: "Initial Deadline"
      });
      console.log("Seeded Programs, Semesters, Courses, and Deadlines");
    }
  } catch (error) {
    console.error("Failed to seed database", error);
  }
}
async function autoLockDeadlines() {
  try {
    const now = new Date();

    const allDeadlines = await storage.getDeadlines();

    for (const d of allDeadlines) {
      if (!d.isLocked && new Date(d.deadlineTimestamp) < now) {
        await db
          .update(deadlines)
          .set({ isLocked: true })
          .where(eq(deadlines.id, d.id));

        console.log(`Locked deadline ${d.id}`);
      }
    }
  } catch (err) {
    console.error("AUTO LOCK ERROR:", err);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Seed database on startup
  seedDatabase();
  setInterval(autoLockDeadlines, 30000);

  app.use(cookieParser());

  // Middleware to authenticate JWT
  const authenticateToken = async (req: any, res: any, next: any) => {
    try {
      const token = req.cookies.token;
      if (!token) return res.status(401).json({ message: "Unauthorized" });

      const decoded = jwt.verify(token, JWT_SECRET) as any;

      const fullUser = await storage.getUser(decoded.id);
      if (!fullUser) return res.status(401).json({ message: "User not found" });

      req.user = fullUser;
      next();
    } catch (err) {
      return res.status(401).json({ message: "Session expired or invalid" });
    }
  };

  function requireAdmin(req: any, res: any, next: any) {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ message: "Forbidden: Admins only" });
    }
    next();
  }

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const { email, password } = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '12h' });
      res.cookie('token', token, { httpOnly: true, maxAge: 12 * 60 * 60 * 1000 });

      res.json({ message: "Logged in successfully", user });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    res.clearCookie('token');
    res.json({ message: "Logged out" });
  });

  app.get(api.auth.me.path, authenticateToken, (req: any, res) => {
    res.json(req.user);
  });

  app.post(api.auth.verifyPassword.path, authenticateToken, async (req: any, res) => {
    try {
      const { password } = api.auth.verifyPassword.input.parse(req.body);
      const user = await storage.getUser(req.user.id);
      if (!user) return res.status(401).json({ message: "User not found" });

      const valid = await bcrypt.compare(password, user.passwordHash);
      res.json({ valid });
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.post(api.auth.resetPassword.path, authenticateToken, async (req: any, res) => {
    try {
      const { currentPassword, newPassword } = api.auth.resetPassword.input.parse(req.body);
      const user = await storage.getUser(req.user.id);
      if (!user) return res.status(401).json({ message: "User not found" });

      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) return res.status(400).json({ message: "Incorrect current password" });

      const hashed = await bcrypt.hash(newPassword, 10);
      await storage.updateUserPassword(user.id, hashed);
      res.json({ message: "Password reset successful" });
    } catch (err: any) {
      console.error("Deadline creation error:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors.map(e => e.message).join(", ") });
      }
      res.status(400).json({ message: err.message || "Validation error" });
    }
  });

  // Programs
  app.get(api.programs.list.path, authenticateToken, async (req, res) => {
    const programs = await storage.getPrograms();
    res.json(programs);
  });

  app.post(api.programs.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const input = api.programs.create.input.parse(req.body);
      const program = await storage.createProgram(input);
      res.status(201).json(program);
    } catch (err: any) {
      console.error("Deadline creation error:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors.map(e => e.message).join(", ") });
      }
      res.status(400).json({ message: err.message || "Validation error" });
    }
  });

  app.patch(api.programs.update.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.programs.update.input.parse(req.body);
      const program = await storage.updateProgram(id, input);
      res.json(program);
    } catch (err: any) {
      let msg = err.message || "Validation error";
      if (err instanceof z.ZodError) {
        msg = err.errors.map(e => e.message).join(", ");
      }
      res.status(400).json({ message: msg });
    }
  });

  app.delete(api.programs.delete.path, authenticateToken, requireAdmin, async (req: any, res) => {
    try {
      const { adminPassword } = api.programs.delete.input.parse(req.body);
      const user = await storage.getUser(req.user.id);
      if (!user) return res.status(401).json({ message: "User not found" });

      const valid = await bcrypt.compare(adminPassword, user.passwordHash);
      if (!valid) return res.status(403).json({ message: "Incorrect admin password" });

      const id = parseInt(req.params.id);
      await storage.deleteProgram(id);
      res.status(204).send();
    } catch (err: any) {
      if (err.message?.includes('foreign key constraint') || err.message?.includes('violates foreign key constraint')) {
        return res.status(400).json({ message: "Cannot delete this program because it contains linked semesters or courses." });
      }
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  // Semesters
  app.get(api.semesters.list.path, authenticateToken, async (req, res) => {
    const semesters = await storage.getSemesters();
    res.json(semesters);
  });

  app.delete(api.deadlines.delete.path, authenticateToken, requireAdmin, async (req: any, res) => {
    try {
      const { adminPassword } = api.deadlines.delete.input.parse(req.body);
      const user = await storage.getUser(req.user.id);
      if (!user) return res.status(401).json({ message: "User not found" });

      const valid = await bcrypt.compare(adminPassword, user.passwordHash);
      if (!valid) return res.status(403).json({ message: "Incorrect admin password" });

      const id = parseInt(req.params.id);
      await storage.deleteDeadline(id);
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  // Semesters (Remove duplicate deadline post route that was here)
  app.post(api.semesters.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const input = api.semesters.create.input.parse(req.body);
      const semester = await storage.createSemester(input);
      res.status(201).json(semester);
    } catch (err: any) {
      console.error("Deadline creation error:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors.map(e => e.message).join(", ") });
      }
      res.status(400).json({ message: err.message || "Validation error" });
    }
  });

  app.patch(api.semesters.update.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.semesters.update.input.parse(req.body);
      const semester = await storage.updateSemester(id, input);
      res.json(semester);
    } catch (err: any) {
      let msg = err.message || "Validation error";
      if (err instanceof z.ZodError) {
        msg = err.errors.map(e => e.message).join(", ");
      }
      res.status(400).json({ message: msg });
    }
  });

  app.delete(api.semesters.delete.path, authenticateToken, requireAdmin, async (req: any, res) => {
    try {
      const { adminPassword } = api.semesters.delete.input.parse(req.body);
      const user = await storage.getUser(req.user.id);
      if (!user) return res.status(401).json({ message: "User not found" });

      const valid = await bcrypt.compare(adminPassword, user.passwordHash);
      if (!valid) return res.status(403).json({ message: "Incorrect admin password" });

      const id = parseInt(req.params.id);
      await storage.deleteSemester(id);
      res.status(204).send();
    } catch (err: any) {
      if (err.message?.includes('foreign key constraint') || err.message?.includes('violates foreign key constraint')) {
        return res.status(400).json({ message: "Cannot delete this semester because it contains linked courses or preferences." });
      }
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.post(api.semesters.toggleType.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const type = req.params.type as "odd" | "even";
      if (type !== "odd" && type !== "even") {
        return res.status(400).json({ message: "Invalid type" });
      }
      await storage.toggleSemestersByType(type);
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  // Courses
  app.get(api.courses.list.path, authenticateToken, async (req, res) => {
    const courses = await storage.getCourses();
    const electives = await storage.getElectives();
    res.json(courses);
  });

  app.post(api.courses.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      let { courseCode, courseName, credits, type, semesterId, syllabusPath } = req.body;

      // 1. Sanitize Input (Auto-fix)
      courseCode = courseCode?.trim().toUpperCase();
      courseName = courseName?.trim();

      if (type) {
        type = type.trim().toLowerCase();
        if (type === "lab") type = "Lab";
        else type = "Theory";
      } else {
        type = "Theory"; // default fallback
      }

      if (!["Theory", "Lab"].includes(type)) {
        type = "Theory";
      }

      const creditsNum = Number(credits);
      const semesterIdNum = Number(semesterId);

      // 2. Smart Validation (Forgiving)
      if (!courseCode || courseCode.length < 3) {
        return res.status(400).json({ message: "Course code must be at least 3 characters" });
      }
      if (!courseName || courseName.length < 3) {
        return res.status(400).json({ message: "Course name is too short" });
      }
      if (isNaN(semesterIdNum)) {
        return res.status(400).json({ message: "Invalid semester selected" });
      }

      const finalCredits = isNaN(creditsNum) || creditsNum < 0 ? 0 : creditsNum;

      // 3. Fetch Semester to extract programId
      const semester = await storage.findSemester(semesterIdNum);
      if (!semester) {
        return res.status(400).json({ message: "Invalid semester selected" });
      }

      const programId = semester.programId;

      const existingCourse = await storage.findCourseByCode(courseCode);
      if (existingCourse) {
        return res.status(400).json({ message: `Course with code ${courseCode} already exists` });
      }

      console.log("Creating course with:", {
        courseCode,
        courseName,
        credits: finalCredits,
        type,
        semesterId: semesterIdNum,
        programId
      });

      // 4. Clean DB Insertion
      const course = await storage.createCourse({
        courseCode,
        courseName,
        credits: finalCredits,
        type,
        semesterId: semesterIdNum,
        programId,
        syllabusPath: syllabusPath || ""
      });

      res.status(201).json(course);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.patch(api.courses.update.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.courses.update.input.parse(req.body);

      // Normalize type for updates
      if (input.type) {
        let type = input.type.trim().toLowerCase();
        if (type === "lab") input.type = "Lab";
        else input.type = "Theory";
      }

      // Automatically derive programId if semesterId is changed
      if (input.semesterId) {
        const semester = await storage.findSemester(input.semesterId);
        if (semester) {
          input.programId = semester.programId;
        }
      }

      console.log(`Updating course ${id} with:`, input);
      const course = await storage.updateCourse(id, input);
      res.json(course);
    } catch (err: any) {
      let msg = err.message || "Validation error";
      if (err instanceof z.ZodError) {
        msg = err.errors.map(e => e.message).join(", ");
      }
      res.status(400).json({ message: msg });
    }
  });

  app.delete(api.courses.delete.path, authenticateToken, requireAdmin, async (req: any, res) => {
    try {
      const { adminPassword } = api.courses.delete.input.parse(req.body);
      const user = await storage.getUser(req.user.id);
      if (!user) return res.status(401).json({ message: "User not found" });

      const valid = await bcrypt.compare(adminPassword, user.passwordHash);
      if (!valid) return res.status(403).json({ message: "Incorrect admin password" });

      const id = parseInt(req.params.id);
      await storage.deleteCourse(id);
      res.status(204).send();
    } catch (err: any) {
      if (err.message?.includes('foreign key constraint') || err.message?.includes('violates foreign key constraint')) {
        return res.status(400).json({ message: "Cannot delete this course because it is already used in a teacher's preference or allocation." });
      }
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  // Electives
  app.get(api.electives.list.path, authenticateToken, async (req, res) => {
    try {
      const electives = await storage.getElectives();
      res.json(electives);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.post(api.electives.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const input = api.electives.create.input.parse(req.body);
      const elective = await storage.createElective(input);
      res.status(201).json(elective);
    } catch (err: any) {
      let msg = err.message || "Validation error";
      if (err instanceof z.ZodError) {
        msg = err.errors.map(e => e.message).join(", ");
      }
      res.status(400).json({ message: msg });
    }
  });

  app.patch(api.electives.update.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.electives.update.input.parse(req.body);
      const elective = await storage.updateElective(id, input);
      res.json(elective);
    } catch (err: any) {
      let msg = err.message || "Validation error";
      if (err instanceof z.ZodError) {
        msg = err.errors.map(e => e.message).join(", ");
      }
      res.status(400).json({ message: msg });
    }
  });

  app.delete(api.electives.delete.path, authenticateToken, requireAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteElective(id);
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.post(api.electives.toggleActive.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const electives = await storage.getElectives();
      const elective = electives.find(e => e.id === id);
      if (!elective) return res.status(404).json({ message: "Elective not found" });

      const updated = await storage.updateElective(id, { isActive: !elective.isActive });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  // Preferences
  app.get(api.preferences.list.path, authenticateToken, async (req: any, res) => {
    let preferences = await storage.getPreferences();
    if (req.user.role === 'FACULTY') {
      preferences = preferences.filter(p => p.facultyId === req.user.id);
    }
    res.json(preferences);
  });

  app.post(api.preferences.create.path, authenticateToken, async (req: any, res) => {
    try {
      const input = api.preferences.create.input.parse(req.body);

      // Check deadline: validate against provided deadlineId or pick the latest one
      const deadlines = await storage.getDeadlines();
      const targetDeadline = input.deadlineId
        ? deadlines.find(d => d.id === input.deadlineId)
        : deadlines[0];

      if (targetDeadline && (new Date() > new Date(targetDeadline.deadlineTimestamp) || targetDeadline.isLocked)) {
        return res.status(400).json({ message: "The selected submission deadline has passed or submissions are locked." });
      }

      input.facultyId = req.user.id; // Override to logged in user
      input.electivesChecklist = input.electivesChecklist || [];
      const preference = await storage.createPreference(input);
      res.status(201).json(preference);
    } catch (err: any) {
      console.error("Deadline creation error:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors.map(e => e.message).join(", ") });
      }
      res.status(400).json({ message: err.message || "Validation error" });
    }
  });
  app.get("/api/preferences/export", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const deadlineId = Number(req.query.deadlineId);
      if (!deadlineId || isNaN(deadlineId)) {
        return res.status(400).json({ message: "Valid deadlineId is required" });
      }

      const allDeadlines = await storage.getDeadlines();
      const targetDeadline = allDeadlines.find(d => d.id === deadlineId);

      if (!targetDeadline) {
        return res.status(404).json({ message: "Deadline not found" });
      }

      const isClosed = targetDeadline.isLocked || new Date(targetDeadline.deadlineTimestamp) < new Date();
      if (!isClosed) {
        return res.status(400).json({ message: "Cannot export preferences for an active deadline" });
      }

      // 2. Fetch all data
      let preferences = await storage.getPreferences();
      // Filter preferences for this specific deadline
      preferences = preferences.filter(p => p.deadlineId === deadlineId);

      const users = await storage.getUsers();
      const courses = await storage.getCourses();
      const semesters = await storage.getSemesters();
      const electives = await storage.getElectives();
      console.log("ALL ELECTIVES:", electives);
      
      // ✅ Keep only latest preference per faculty for this deadline
      const latestPreferencesMap = new Map<number, any>();

      for (const p of preferences) {
        const existing = latestPreferencesMap.get(p.facultyId);
        const pTime = p.submittedAt ? new Date(p.submittedAt).getTime() : 0;
        const eTime = existing?.submittedAt ? new Date(existing.submittedAt).getTime() : 0;

        if (!existing || pTime > eTime) {
          latestPreferencesMap.set(p.facultyId, p);
        }
      }

      const filteredPreferences = Array.from(latestPreferencesMap.values());

      const getCourseName = (id: number | null) => {
        if (!id) return "";
        const course = courses.find(c => c.id === id);
        return course ? course.courseName : "";
      };
      const getCourseNamesList = (ids: any) => {
        if (!ids) return "";
        if (typeof ids === "string") {
          try {
            ids = JSON.parse(ids);
          } catch {
            return "";
          }
        }
        if (!Array.isArray(ids)) return "";
        return ids
          .map(id => {
            const course = courses.find(c => c.id === Number(id));
            return course ? course.courseName : "";
          })
          .filter(Boolean)
          .join(", ");
      };
      const getElectiveNames = (ids: any) => {
        if (!ids) return "";

        if (typeof ids === "string") {
          try {
            ids = JSON.parse(ids);
          } catch {
            return "";
          }
        }

        if (!Array.isArray(ids)) return "";

        return ids
          .map(id => {
            const elective = electives.find(e => e.id === Number(id)); // ✅ CORRECT TABLE
            return elective ? elective.courseName : "";
          })
          .filter(Boolean)
          .join(", ");
      };

      // 4. Build CSV rows
      const rows = filteredPreferences.map(p => {
        console.log("SAVED ELECTIVE IDS:", p.electivesChecklist);
        console.log("Electives raw:", p.electivesChecklist);
        const user = users.find(u => u.id === p.facultyId);

        return {
          "Faculty Name": user?.name || "",
          "Email": user?.email || "",
          "Theory Pref 1": getCourseName(p.theoryPref1),
          "Theory Pref 2": getCourseName(p.theoryPref2),
          "Theory Pref 3": getCourseName(p.theoryPref3),
          "Theory Pref 4": getCourseName(p.theoryPref4),
          "Lab Pref 1": getCourseName(p.labPref1),
          "Lab Pref 2": getCourseName(p.labPref2),
          "Lab Pref 3": getCourseName(p.labPref3),
          "Courses Checklist": getCourseNamesList(p.coursesChecklist ?? []),
          "Electives": getElectiveNames(p.electivesChecklist ?? [])
        };
      });

      // 5. Convert to CSV
      const parser = new Parser();
      const csv = parser.parse(rows);

      // 6. Send file
      res.header("Content-Type", "text/csv");
      res.attachment("preferences.csv");
      return res.send(csv);

    } catch (err) {
      console.error("EXPORT ERROR:", err);
      res.status(500).json({ message: "Failed to export preferences" });
    }
  });

  app.get(api.deadlines.list.path, authenticateToken, async (req, res) => {
    await autoLockDeadlines();

    const deadlines = await storage.getDeadlines();
    res.json(deadlines);
  });

  app.post(api.deadlines.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      console.log("Create deadline request body:", req.body);
      const input = api.deadlines.create.input.parse(req.body);
      const deadline = await storage.createDeadline(input);
      res.status(201).json(deadline);
    } catch (err: any) {
      console.error("Deadline creation error:", err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors.map(e => e.message).join(", ") });
      }
      res.status(400).json({ message: err.message || "Validation error" });
    }
  });

  app.patch("/api/deadlines/:id/lock", async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);

      await db
        .update(deadlines)
        .set({ isLocked: true })
        .where(eq(deadlines.id, id));

      res.json({ success: true });
    } catch (err) {
      console.error("LOCK ERROR:", err);
      res.status(500).json({ error: "Failed to lock deadline" });
    }
  });

  // User Management
  app.get(api.users.list.path, authenticateToken, async (req, res) => {
    try {
      const users = await storage.getUsers();
      const safeUsers = users.map(u => {
        const { passwordHash, ...safeUser } = u;
        return safeUser;
      });
      res.json(safeUsers);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.post(api.users.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const input = adminCreateUserSchema.parse(req.body);

      const existingUser = await storage.getUserByEmail(input.email);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }

      const passwordHash = await bcrypt.hash(input.password, 10);
      const user = await storage.createUser({
        name: input.name,
        email: input.email,
        role: input.role,
        passwordHash
      });

      res.status(201).json(user);
    } catch (err: any) {
      let msg = err.message || "Validation error";
      if (err instanceof z.ZodError) {
        msg = err.errors.map(e => e.message).join(", ");
      }
      res.status(400).json({ message: msg });
    }
  });

  app.patch(api.users.update.path, authenticateToken, requireAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = adminUpdateUserSchema.parse(req.body);

      // Verify admin password
      const admin = await storage.getUser(req.user.id);
      if (!admin) return res.status(401).json({ message: "Admin not found" });

      const valid = await bcrypt.compare(input.adminPassword, admin.passwordHash);
      if (!valid) return res.status(403).json({ message: "Incorrect admin password" });

      const updateData: any = { ...input };
      delete updateData.adminPassword;

      if (input.email) {
        const existingUser = await storage.getUserByEmail(input.email);
        if (existingUser && existingUser.id !== id) {
          return res.status(400).json({ message: "Email is already taken by another user" });
        }
      }

      if (input.password) {
        updateData.passwordHash = await bcrypt.hash(input.password, 10);
        delete updateData.password;
      }

      const user = await storage.updateUser(id, updateData);
      res.json(user);
    } catch (err: any) {
      let msg = err.message || "Validation error";
      if (err instanceof z.ZodError) {
        msg = err.errors.map(e => e.message).join(", ");
      }
      res.status(400).json({ message: msg });
    }
  });

  app.delete(api.users.delete.path, authenticateToken, requireAdmin, async (req: any, res) => {
    try {
      const { adminPassword } = api.users.delete.input.parse(req.body);
      const admin = await storage.getUser(req.user.id);
      if (!admin) return res.status(401).json({ message: "Admin not found" });

      const valid = await bcrypt.compare(adminPassword, admin.passwordHash);
      if (!valid) return res.status(403).json({ message: "Incorrect admin password" });

      const id = parseInt(req.params.id);

      // Prevent deleting self
      if (id === req.user.id) {
        return res.status(400).json({ message: "You cannot delete your own account" });
      }

      await storage.deleteUser(id);
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  // Admin Dashboard Stats
  app.get(api.dashboard.adminStats.path, authenticateToken, requireAdmin, async (req, res) => {
    const faculty = await storage.getFacultyUsers();

    // Identify the reporting cycle (selected deadline or latest)
    let selectedDeadline: any = undefined;
    const { deadlineId } = req.query;

    if (deadlineId) {
      const allDeadlines = await storage.getDeadlines();
      selectedDeadline = allDeadlines.find(d => d.id === Number(deadlineId));
    } else {
      selectedDeadline = (await storage.getDeadlines())[0];
    }

    const currentDeadlineId = selectedDeadline?.id || -1;

    // Faculty submission trends:
    // Y-axis = number of distinct faculty who submitted preferences on that day.
    // This is used by the admin dashboard "Submission Trends" line chart.
    const dayExpr = sql`date_trunc('day', ${preferences.submittedAt})`;
    const submissionTrends = await db
      .select({
        date: sql<string>`to_char(${dayExpr}, 'YYYY-MM-DD')`.as("date"),
        submissions: sql<number>`count(distinct ${preferences.facultyId})::int`.as("submissions"),
      })
      .from(preferences)
      .where(sql`${preferences.submittedAt} >= now() - interval '30 days'`)
      .groupBy(dayExpr)
      .orderBy(dayExpr);

    // Ensure numbers for the chart (pg can return numeric types as strings).
    const normalizedSubmissionTrends = submissionTrends.map((t) => ({
      date: t.date,
      submissions: Math.max(0, Math.trunc(Number(t.submissions))),
    }));

    // Course demand:
    // Count how many distinct faculty chose each course across all 7 preference slots for the selected cycle.
    const courseDemandRes = await pool.query(
      `
      WITH all_courses AS (
        SELECT faculty_id, theory_pref_1 AS course_id FROM preferences WHERE theory_pref_1 IS NOT NULL AND deadline_id = $1
        UNION ALL
        SELECT faculty_id, theory_pref_2 AS course_id FROM preferences WHERE theory_pref_2 IS NOT NULL AND deadline_id = $1
        UNION ALL
        SELECT faculty_id, theory_pref_3 AS course_id FROM preferences WHERE theory_pref_3 IS NOT NULL AND deadline_id = $1
        UNION ALL
        SELECT faculty_id, theory_pref_4 AS course_id FROM preferences WHERE theory_pref_4 IS NOT NULL AND deadline_id = $1
        UNION ALL
        SELECT faculty_id, lab_pref_1 AS course_id FROM preferences WHERE lab_pref_1 IS NOT NULL AND deadline_id = $1
        UNION ALL
        SELECT faculty_id, lab_pref_2 AS course_id FROM preferences WHERE lab_pref_2 IS NOT NULL AND deadline_id = $1
        UNION ALL
        SELECT faculty_id, lab_pref_3 AS course_id FROM preferences WHERE lab_pref_3 IS NOT NULL AND deadline_id = $1
      )
      SELECT
        c.course_code AS "courseCode",
        c.course_name AS "courseName",
        count(DISTINCT ac.faculty_id)::int AS "demand"
      FROM all_courses ac
      JOIN courses c ON c.id = ac.course_id
      GROUP BY c.course_code, c.course_name
      ORDER BY demand DESC
      LIMIT 10
      `,
      [currentDeadlineId]
    );

    const courseDemand = courseDemandRes.rows.map((r: any) => ({
      courseCode: String(r.courseCode),
      courseName: String(r.courseName),
      demand: Math.max(0, Math.trunc(Number(r.demand))),
    }));

    // Calculate simple stats for the selected cycle
    let submissionsCount = 0;
    if (selectedDeadline) {
      const [result] = await db
        .select({
          count: sql<number>`count(distinct ${preferences.facultyId})::int`
        })
        .from(preferences)
        .where(eq(preferences.deadlineId, selectedDeadline.id));
      submissionsCount = result?.count || 0;
    }

    res.json({
      totalFaculty: faculty.length,
      totalSubmissions: submissionsCount,
      pendingSubmissions: Math.max(0, faculty.length - submissionsCount),
      courseDemand,
      submissionTrends: normalizedSubmissionTrends
    });
  });

  // Email Notifications Routes
  app.get("/api/email-senders", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const senders = await storage.getEmailSenders();
      res.json(senders);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.post("/api/email-senders", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const input = insertEmailSenderSchema.parse(req.body);
      const sender = await storage.createEmailSender(input);
      res.status(201).json(sender);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors.map(e => e.message).join(", ") });
      }
      res.status(400).json({ message: err.message || "Validation error" });
    }
  });

  app.patch("/api/email-senders/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = insertEmailSenderSchema.partial().parse(req.body);
      const sender = await storage.updateEmailSender(id, input);
      res.json(sender);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors.map(e => e.message).join(", ") });
      }
      res.status(400).json({ message: err.message || "Validation error" });
    }
  });

  app.delete("/api/email-senders/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteEmailSender(id);
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.get("/api/email-settings", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const settings = await storage.getEmailSettings();
      res.json(settings);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.patch("/api/email-settings", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { key, value } = req.body;
      if (!key || !value) return res.status(400).json({ message: "Key and value are required" });
      const setting = await storage.updateEmailSetting(key, value);
      res.json(setting);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.get("/api/recipients", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  app.post("/api/send-email", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { senderId, recipientIds, subject, body } = req.body;
      if (!senderId || !recipientIds || !subject || !body) {
        return res.status(400).json({ message: "All fields are required" });
      }

      const senders = await storage.getEmailSenders();
      const sender = senders.find(s => s.id === senderId);
      if (!sender) return res.status(404).json({ message: "Sender not found" });

      const allUsers = await storage.getUsers();
      const selectedRecipients = allUsers.filter(u => recipientIds.includes(u.id));
      const emails = selectedRecipients.map(u => u.email);

      if (emails.length === 0) return res.status(400).json({ message: "No recipients selected" });

      await sendEmail({
        from: sender.email,
        to: emails,
        subject,
        body,
        appPassword: sender.appPassword
      });

      res.json({ success: true, message: "Emails sent successfully" });
    } catch (err: any) {
      console.error("SEND EMAIL ERROR:", err);
      res.status(500).json({ message: err.message || "Failed to send emails" });
    }
  });

  // Previous Allocations
  app.get("/api/previous-allocations", authenticateToken, async (req, res) => {
    try {
      const facultyId = req.query.facultyId ? parseInt(req.query.facultyId as string) : undefined;
      const courseId = req.query.courseId ? parseInt(req.query.courseId as string) : undefined;
      const electiveId = req.query.electiveId ? parseInt(req.query.electiveId as string) : undefined;

      const allocations = await storage.getPreviousAllocations(facultyId, courseId, electiveId);
      res.json(allocations);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/previous-allocations", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const parsed = insertPreviousAllocationSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json(parsed.error);
      const allocation = await storage.createPreviousAllocation(parsed.data);
      res.status(201).json(allocation);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/previous-allocations/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const allocation = await storage.updatePreviousAllocation(id, req.body);
      res.json(allocation);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/previous-allocations/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePreviousAllocation(id);
      res.status(204).end();
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  return httpServer;
}

