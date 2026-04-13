import type { Express } from "express";
import type { Server } from "http";
import { db, pool } from "./db";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import cookieParser from "cookie-parser";
import { preferences, courses } from "@shared/schema";
import { sql } from "drizzle-orm";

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
        type: "THEORY",
        syllabusPath: ""
      });

      await storage.createCourse({
        programId: prog.id,
        semesterId: sem.id,
        courseCode: "CS101L",
        courseName: "Intro to Programming Lab",
        credits: 2,
        type: "LAB",
        syllabusPath: ""
      });

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      await storage.createDeadline({
        semesterId: sem.id,
        deadlineTimestamp: tomorrow,
        isLocked: false
      });
      console.log("Seeded Programs, Semesters, Courses, and Deadlines");
    }
  } catch (error) {
    console.error("Failed to seed database", error);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Seed database on startup
  seedDatabase();

  app.use(cookieParser());

  // Middleware to authenticate JWT
  const authenticateToken = async (req: any, res: any, next: any) => {
    const token = req.cookies.token;
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    jwt.verify(token, JWT_SECRET, async (err: any, user: any) => {
      if (err) return res.status(401).json({ message: "Session expired or invalid" });
      const fullUser = await storage.getUser(user.id);
      if (!fullUser) return res.status(401).json({ message: "User not found" });
      req.user = fullUser;
      next();
    });
  };

  const requireAdmin = (req: any, res: any, next: any) => {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ message: "Forbidden: Admins only" });
    }
    next();
  };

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
    } catch (err) {
      res.status(400).json({ message: "Validation error" });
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

  app.delete(api.programs.delete.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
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

  app.post(api.semesters.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const input = api.semesters.create.input.parse(req.body);
      const semester = await storage.createSemester(input);
      res.status(201).json(semester);
    } catch (err) {
      res.status(400).json({ message: "Validation error" });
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

  app.delete(api.semesters.delete.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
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
    res.json(courses);
  });

  app.post(api.courses.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const input = api.courses.create.input.parse(req.body);
      const course = await storage.createCourse(input);
      res.status(201).json(course);
    } catch (err: any) {
      let msg = "Validation error";
      if (err instanceof z.ZodError) {
        msg = err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(", ");
      }
      res.status(400).json({ message: msg });
    }
  });

  app.patch(api.courses.update.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.courses.update.input.parse(req.body);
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

  app.delete(api.courses.delete.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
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
      
      // Check deadline
      const deadlines = await storage.getDeadlines();
      const activeDeadline = deadlines.find(d => d.semesterId === input.semesterId);
      
      if (activeDeadline && new Date() > new Date(activeDeadline.deadlineTimestamp) || activeDeadline?.isLocked) {
        return res.status(400).json({ message: "Deadline has passed or submissions are locked" });
      }

      input.facultyId = req.user.id; // Override to logged in user

      const preference = await storage.createPreference(input);
      res.status(201).json(preference);
    } catch (err) {
      res.status(400).json({ message: "Validation error" });
    }
  });

  // Deadlines
  app.get(api.deadlines.list.path, authenticateToken, async (req, res) => {
    const deadlines = await storage.getDeadlines();
    res.json(deadlines);
  });

  app.post(api.deadlines.create.path, authenticateToken, requireAdmin, async (req, res) => {
    try {
      const input = {
        ...api.deadlines.create.input.parse(req.body),
        deadlineTimestamp: new Date(req.body.deadlineTimestamp)
      };
      const deadline = await storage.createDeadline(input);
      res.status(201).json(deadline);
    } catch (err) {
      res.status(400).json({ message: "Validation error" });
    }
  });

  // Admin Dashboard Stats
  app.get(api.dashboard.adminStats.path, authenticateToken, requireAdmin, async (req, res) => {
    const faculty = await storage.getFacultyUsers();
    const prefs = await storage.getPreferences();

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
    // Count how many distinct faculty chose each course across all preference submissions.
    // (Unnest both theory_course_ids and lab_course_ids)
    const courseDemandRes = await pool.query(
      `
      WITH all_courses AS (
        SELECT faculty_id, unnest(theory_course_ids) AS course_id
        FROM preferences
        UNION ALL
        SELECT faculty_id, unnest(lab_course_ids) AS course_id
        FROM preferences
      )
      SELECT
        c.course_code AS "courseCode",
        count(DISTINCT ac.faculty_id)::int AS "demand"
      FROM all_courses ac
      JOIN courses c ON c.id = ac.course_id
      GROUP BY c.course_code
      ORDER BY demand DESC
      LIMIT 10
      `
    );

    const courseDemand = courseDemandRes.rows.map((r: any) => ({
      courseCode: String(r.courseCode),
      demand: Math.max(0, Math.trunc(Number(r.demand))),
    }));

    // Calculate simple stats
    res.json({
      totalFaculty: faculty.length,
      totalSubmissions: prefs.length,
      pendingSubmissions: Math.max(0, faculty.length - prefs.length),
      courseDemand,
      submissionTrends: normalizedSubmissionTrends
    });
  });

  return httpServer;
}
