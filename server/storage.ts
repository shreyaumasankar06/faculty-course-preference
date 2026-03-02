import { db } from "./db";
import {
  users, programs, semesters, courses, previousAllocations,
  preferences, deadlines, notifications, auditLogs,
  type User, type InsertUser, type Program, type InsertProgram,
  type Semester, type InsertSemester, type Course, type InsertCourse,
  type PreviousAllocation, type InsertPreviousAllocation,
  type Preference, type InsertPreference, type Deadline, type InsertDeadline,
  type Notification, type InsertNotification, type AuditLog, type InsertAuditLog
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getFacultyUsers(): Promise<User[]>;

  // Programs
  getPrograms(): Promise<Program[]>;
  createProgram(program: InsertProgram): Promise<Program>;

  // Semesters
  getSemesters(): Promise<Semester[]>;
  createSemester(semester: InsertSemester): Promise<Semester>;
  setActiveSemester(id: number): Promise<Semester>;

  // Courses
  getCourses(): Promise<Course[]>;
  createCourse(course: InsertCourse): Promise<Course>;

  // Preferences
  getPreferences(): Promise<Preference[]>;
  createPreference(preference: InsertPreference): Promise<Preference>;

  // Deadlines
  getDeadlines(): Promise<Deadline[]>;
  createDeadline(deadline: InsertDeadline): Promise<Deadline>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getFacultyUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, "FACULTY"));
  }

  async getPrograms(): Promise<Program[]> {
    return await db.select().from(programs);
  }

  async createProgram(insertProgram: InsertProgram): Promise<Program> {
    const [program] = await db.insert(programs).values(insertProgram).returning();
    return program;
  }

  async getSemesters(): Promise<Semester[]> {
    return await db.select().from(semesters);
  }

  async createSemester(insertSemester: InsertSemester): Promise<Semester> {
    const [semester] = await db.insert(semesters).values(insertSemester).returning();
    return semester;
  }

  async setActiveSemester(id: number): Promise<Semester> {
    await db.update(semesters).set({ isActive: false });
    const [semester] = await db.update(semesters).set({ isActive: true }).where(eq(semesters.id, id)).returning();
    return semester;
  }

  async getCourses(): Promise<Course[]> {
    return await db.select().from(courses);
  }

  async createCourse(insertCourse: InsertCourse): Promise<Course> {
    const [course] = await db.insert(courses).values(insertCourse).returning();
    return course;
  }

  async getPreferences(): Promise<Preference[]> {
    return await db.select().from(preferences);
  }

  async createPreference(insertPreference: InsertPreference): Promise<Preference> {
    const [preference] = await db.insert(preferences).values(insertPreference).returning();
    return preference;
  }

  async getDeadlines(): Promise<Deadline[]> {
    return await db.select().from(deadlines).orderBy(desc(deadlines.deadlineTimestamp));
  }

  async createDeadline(insertDeadline: InsertDeadline): Promise<Deadline> {
    const [deadline] = await db.insert(deadlines).values(insertDeadline).returning();
    return deadline;
  }
}

export const storage = new DatabaseStorage();
