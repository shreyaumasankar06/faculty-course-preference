import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(), // ADMIN, FACULTY
  createdAt: timestamp("created_at").defaultNow(),
});

export const programs = pgTable("programs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

export const semesters = pgTable("semesters", {
  id: serial("id").primaryKey(),
  programId: integer("program_id").notNull(), // references programs.id
  name: text("name").notNull(),
  isActive: boolean("is_active").default(false),
  odd_or_even: integer("odd_or_even"), // 0 = Odd, 1 = Even
});

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  programId: integer("program_id").notNull(), // references programs.id
  semesterId: integer("semester_id").notNull(), // references semesters.id
  courseCode: text("course_code").notNull(),
  courseName: text("course_name").notNull(),
  credits: integer("credits").notNull(),
  type: text("type").notNull().default('Theory'), // Theory, Lab
  syllabusPath: text("syllabus_path"),
});

export const previousAllocations = pgTable("previous_allocations", {
  id: serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull().references(() => users.id),
  semesterId: integer("semester_id").notNull().references(() => semesters.id),
  courseId: integer("course_id").references(() => courses.id), // references courses.id (optional)
  electiveId: integer("elective_id").references(() => electives.id), // references electives.id (optional)
  academicYear: text("academic_year").notNull(), // e.g. 2020-21
});

export const preferences = pgTable("preferences", {
  id: serial("id").primaryKey(),
  facultyId: integer("faculty_id").notNull(), // references users.id
  deadlineId: integer("deadline_id").notNull(), // references deadlines.id
  theoryPref1: integer("theory_pref_1"), // references courses.id
  theoryPref2: integer("theory_pref_2"), // references courses.id
  theoryPref3: integer("theory_pref_3"), // references courses.id
  theoryPref4: integer("theory_pref_4"), // references courses.id
  labPref1: integer("lab_pref_1"), // references courses.id
  labPref2: integer("lab_pref_2"), // references courses.id
  labPref3: integer("lab_pref_3"), // references courses.id
  coursesChecklist: integer("courses_checklist").array(), // array of course ids
  electivesChecklist: integer("electives_checklist").array(), // array of elective ids
  submittedAt: timestamp("submitted_at").defaultNow(),
});

export const deadlines = pgTable("deadlines", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default(''),
  deadlineTimestamp: timestamp("deadline_timestamp").notNull(),
  isLocked: boolean("is_locked").default(false),
});

export const electives = pgTable("electives", {
  id: serial("id").primaryKey(),
  courseCode: text("course_code").notNull(),
  courseName: text("course_name").notNull(),
  credits: integer("credits").notNull(),
  syllabusPath: text("syllabus_path"),
  isActive: boolean("is_active").default(false).notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  roleTarget: text("role_target").notNull(), // ADMIN, FACULTY, ALL
  createdAt: timestamp("created_at").defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(), // references users.id
  action: text("action").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const emailSenders = pgTable("email_senders", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  appPassword: text("app_password").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const emailSettings = pgTable("email_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertProgramSchema = createInsertSchema(programs).omit({ id: true });
export const insertSemesterSchema = createInsertSchema(semesters)
  .omit({ id: true })
  .extend({
    programId: z.coerce.number(),
    odd_or_even: z.coerce.number().optional()
  });
export const insertCourseSchema = createInsertSchema(courses)
  .omit({ id: true })
  .extend({
    programId: z.number().optional(),
    credits: z.number().min(0, "Credits cannot be negative").max(4, "Credits cannot be more than 4")
  });
export const insertPreviousAllocationSchema = createInsertSchema(previousAllocations).omit({ id: true });
export const insertPreferenceSchema = createInsertSchema(preferences).omit({ id: true, submittedAt: true });
export const insertDeadlineSchema = createInsertSchema(deadlines)
  .omit({ id: true })
  .extend({
    deadlineTimestamp: z.coerce.date()
  });
export const insertElectiveSchema = createInsertSchema(electives).omit({ id: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, timestamp: true });
export const insertEmailSenderSchema = createInsertSchema(emailSenders).omit({ id: true, createdAt: true });
export const insertEmailSettingsSchema = createInsertSchema(emailSettings).omit({ id: true, updatedAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Program = typeof programs.$inferSelect;
export type InsertProgram = z.infer<typeof insertProgramSchema>;
export type Semester = typeof semesters.$inferSelect;
export type InsertSemester = z.infer<typeof insertSemesterSchema>;
export type Course = typeof courses.$inferSelect;
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type PreviousAllocation = typeof previousAllocations.$inferSelect;
export type InsertPreviousAllocation = z.infer<typeof insertPreviousAllocationSchema>;
export type Preference = typeof preferences.$inferSelect;
export type InsertPreference = z.infer<typeof insertPreferenceSchema>;
export type Deadline = typeof deadlines.$inferSelect;
export type InsertDeadline = z.infer<typeof insertDeadlineSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Elective = typeof electives.$inferSelect;
export type InsertElective = z.infer<typeof insertElectiveSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type EmailSender = typeof emailSenders.$inferSelect;
export type InsertEmailSender = z.infer<typeof insertEmailSenderSchema>;
export type EmailSettings = typeof emailSettings.$inferSelect;
export type InsertEmailSettings = z.infer<typeof insertEmailSettingsSchema>;
