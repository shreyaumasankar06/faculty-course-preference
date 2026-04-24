import { db } from "./db";
import {
  users, programs, semesters, courses, previousAllocations,
  preferences, deadlines, electives, notifications, auditLogs, emailSenders, emailSettings,
  type User, type InsertUser, type Program, type InsertProgram,
  type Semester, type InsertSemester, type Course, type InsertCourse,
  type PreviousAllocation, type InsertPreviousAllocation,
  type Preference, type InsertPreference, type Deadline, type InsertDeadline,
  type Notification, type InsertNotification, type Elective, type InsertElective, type AuditLog, type InsertAuditLog,
  type EmailSender, type InsertEmailSender, type EmailSettings, type InsertEmailSettings
} from "@shared/schema";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getFacultyUsers(): Promise<User[]>;
  getUsers(): Promise<User[]>;
  updateUserPassword(id: number, hashedPassword: string): Promise<void>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  deleteUser(id: number): Promise<void>;

  // Programs
  getPrograms(): Promise<Program[]>;
  createProgram(program: InsertProgram): Promise<Program>;
  updateProgram(id: number, program: Partial<InsertProgram>): Promise<Program>;
  deleteProgram(id: number): Promise<void>;

  // Semesters
  getSemesters(): Promise<Semester[]>;
  createSemester(semester: InsertSemester): Promise<Semester>;
  updateSemester(id: number, semester: Partial<InsertSemester>): Promise<Semester>;
  deleteSemester(id: number): Promise<void>;
  toggleSemestersByType(type: "odd" | "even"): Promise<void>;
  findSemester(id: number): Promise<Semester | undefined>;

  // Courses
  getCourses(): Promise<Course[]>;
  createCourse(course: InsertCourse): Promise<Course>;
  updateCourse(id: number, course: Partial<InsertCourse>): Promise<Course>;
  deleteCourse(id: number): Promise<void>;
  findCourseByCode(code: string): Promise<Course | undefined>;

  // Preferences
  getPreferences(): Promise<Preference[]>;
  createPreference(preference: InsertPreference): Promise<Preference>;

  // Deadlines
  getDeadlines(): Promise<Deadline[]>;
  createDeadline(deadline: InsertDeadline): Promise<Deadline>;
  deleteDeadline(id: number): Promise<void>;

  // Electives
  getElectives(): Promise<Elective[]>;
  createElective(elective: InsertElective): Promise<Elective>;
  updateElective(id: number, elective: Partial<InsertElective>): Promise<Elective>;
  deleteElective(id: number): Promise<void>;

  // Email Notifications
  getEmailSenders(): Promise<EmailSender[]>;
  createEmailSender(sender: InsertEmailSender): Promise<EmailSender>;
  updateEmailSender(id: number, sender: Partial<InsertEmailSender>): Promise<EmailSender>;
  deleteEmailSender(id: number): Promise<void>;
  getEmailSettings(): Promise<EmailSettings[]>;
  updateEmailSetting(key: string, value: string): Promise<EmailSettings>;

  // Previous Allocations
  getPreviousAllocations(facultyId?: number, courseId?: number, electiveId?: number): Promise<PreviousAllocation[]>;
  createPreviousAllocation(allocation: InsertPreviousAllocation): Promise<PreviousAllocation>;
  updatePreviousAllocation(id: number, allocation: Partial<InsertPreviousAllocation>): Promise<PreviousAllocation>;
  deletePreviousAllocation(id: number): Promise<void>;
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
  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }
  async updateUserPassword(id: number, hashedPassword: string): Promise<void> {
    await db.update(users).set({ passwordHash: hashedPassword }).where(eq(users.id, id));
  }
  async updateUser(id: number, partialUser: Partial<InsertUser>): Promise<User> {
    const [user] = await db.update(users).set(partialUser).where(eq(users.id, id)).returning();
    return user;
  }
  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getPrograms(): Promise<Program[]> {
    return await db.select().from(programs);
  }

  async createProgram(insertProgram: InsertProgram): Promise<Program> {
    const [program] = await db.insert(programs).values(insertProgram).returning();
    return program;
  }

  async updateProgram(id: number, partialProgram: Partial<InsertProgram>): Promise<Program> {
    const [program] = await db.update(programs).set(partialProgram).where(eq(programs.id, id)).returning();
    return program;
  }

  async deleteProgram(id: number): Promise<void> {
    await db.delete(programs).where(eq(programs.id, id));
  }

  async getSemesters(): Promise<Semester[]> {
    return await db.select().from(semesters);
  }

  async createSemester(insertSemester: InsertSemester): Promise<Semester> {
    const [semester] = await db.insert(semesters).values(insertSemester).returning();
    return semester;
  }

  async updateSemester(id: number, partialSemester: Partial<InsertSemester>): Promise<Semester> {
    const [semester] = await db.update(semesters).set(partialSemester).where(eq(semesters.id, id)).returning();
    return semester;
  }

  async deleteSemester(id: number): Promise<void> {
    await db.delete(semesters).where(eq(semesters.id, id));
  }

  async toggleSemestersByType(type: "odd" | "even"): Promise<void> {
    const activeValue = type === "odd" ? 0 : 1;
    const inactiveValue = type === "odd" ? 1 : 0;

    await db.update(semesters).set({ isActive: true }).where(eq(semesters.odd_or_even, activeValue));
    await db.update(semesters).set({ isActive: false }).where(eq(semesters.odd_or_even, inactiveValue));
  }

  async findSemester(id: number): Promise<Semester | undefined> {
    const [semester] = await db.select().from(semesters).where(eq(semesters.id, id));
    return semester;
  }

  async getCourses(): Promise<Course[]> {
    return await db.select().from(courses);
  }

  async createCourse(insertCourse: InsertCourse): Promise<Course> {
    const [course] = await db.insert(courses).values(insertCourse as any).returning();
    return course;
  }

  async updateCourse(id: number, partialCourse: Partial<InsertCourse>): Promise<Course> {
    const [course] = await db.update(courses).set(partialCourse as any).where(eq(courses.id, id)).returning();
    return course;
  }

  async deleteCourse(id: number): Promise<void> {
    await db.delete(courses).where(eq(courses.id, id));
  }

  async findCourseByCode(code: string): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.courseCode, code));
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
  async deleteDeadline(id: number): Promise<void> {
    await db.delete(deadlines).where(eq(deadlines.id, id));
  }

  // Electives
  async getElectives(): Promise<Elective[]> {
    return await db.select().from(electives);
  }

  async createElective(insertElective: InsertElective): Promise<Elective> {
    const [elective] = await db.insert(electives).values(insertElective).returning();
    return elective;
  }

  async updateElective(id: number, partialElective: Partial<InsertElective>): Promise<Elective> {
    const [elective] = await db.update(electives).set(partialElective).where(eq(electives.id, id)).returning();
    return elective;
  }

  async deleteElective(id: number): Promise<void> {
    await db.delete(electives).where(eq(electives.id, id));
  }

  // Email Notifications
  async getEmailSenders(): Promise<EmailSender[]> {
    return await db.select().from(emailSenders);
  }

  async createEmailSender(insertEmailSender: InsertEmailSender): Promise<EmailSender> {
    const [sender] = await db.insert(emailSenders).values(insertEmailSender).returning();
    return sender;
  }

  async updateEmailSender(id: number, partialSender: Partial<InsertEmailSender>): Promise<EmailSender> {
    const [sender] = await db.update(emailSenders).set(partialSender).where(eq(emailSenders.id, id)).returning();
    return sender;
  }

  async deleteEmailSender(id: number): Promise<void> {
    await db.delete(emailSenders).where(eq(emailSenders.id, id));
  }

  async getEmailSettings(): Promise<EmailSettings[]> {
    return await db.select().from(emailSettings);
  }

  async updateEmailSetting(key: string, value: string): Promise<EmailSettings> {
    const [existing] = await db.select().from(emailSettings).where(eq(emailSettings.key, key));
    if (existing) {
      const [updated] = await db.update(emailSettings).set({ value, updatedAt: new Date() }).where(eq(emailSettings.key, key)).returning();
      return updated;
    } else {
      const [inserted] = await db.insert(emailSettings).values({ key, value }).returning();
      return inserted;
    }
  }

  // Previous Allocations
  async getPreviousAllocations(facultyId?: number, courseId?: number, electiveId?: number): Promise<PreviousAllocation[]> {
    const conditions = [];
    if (facultyId) conditions.push(eq(previousAllocations.facultyId, facultyId));
    if (courseId) conditions.push(eq(previousAllocations.courseId, courseId));
    if (electiveId) conditions.push(eq(previousAllocations.electiveId, electiveId));

    let query = db.select().from(previousAllocations);

    if (conditions.length > 0) {
      return await query.where(and(...conditions)).orderBy(desc(previousAllocations.academicYear));
    }

    return await query.orderBy(desc(previousAllocations.academicYear));
  }

  async createPreviousAllocation(insertAllocation: InsertPreviousAllocation): Promise<PreviousAllocation> {
    const [allocation] = await db.insert(previousAllocations).values(insertAllocation).returning();
    return allocation;
  }

  async updatePreviousAllocation(id: number, partialAllocation: Partial<InsertPreviousAllocation>): Promise<PreviousAllocation> {
    const [allocation] = await db.update(previousAllocations).set(partialAllocation).where(eq(previousAllocations.id, id)).returning();
    return allocation;
  }

  async deletePreviousAllocation(id: number): Promise<void> {
    await db.delete(previousAllocations).where(eq(previousAllocations.id, id));
  }
}

export const storage = new DatabaseStorage();
