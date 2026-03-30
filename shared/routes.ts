import { z } from 'zod';
import { 
  insertUserSchema, insertProgramSchema, insertSemesterSchema, 
  insertCourseSchema, insertPreferenceSchema, insertDeadlineSchema,
  type User, type Program, type Semester, type Course, type Preference, type Deadline
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/login' as const,
      input: z.object({
        email: z.string().email(),
        password: z.string()
      }),
      responses: {
        200: z.object({ message: z.string(), user: z.custom<User>() }),
        401: errorSchemas.unauthorized,
      }
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout' as const,
      responses: {
        200: z.object({ message: z.string() }),
      }
    },
    me: {
      method: 'GET' as const,
      path: '/api/me' as const,
      responses: {
        200: z.custom<User>(),
        401: errorSchemas.unauthorized,
      }
    }
  },
  programs: {
    list: {
      method: 'GET' as const,
      path: '/api/programs' as const,
      responses: {
        200: z.array(z.custom<Program>()),
      }
    },
    create: {
      method: 'POST' as const,
      path: '/api/programs' as const,
      input: insertProgramSchema,
      responses: {
        201: z.custom<Program>(),
      }
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/programs/:id' as const,
      input: insertProgramSchema.partial(),
      responses: {
        200: z.custom<Program>(),
      }
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/programs/:id' as const,
      responses: {
        204: z.undefined(),
      }
    }
  },
  semesters: {
    list: {
      method: 'GET' as const,
      path: '/api/semesters' as const,
      responses: {
        200: z.array(z.custom<Semester>()),
      }
    },
    create: {
      method: 'POST' as const,
      path: '/api/semesters' as const,
      input: insertSemesterSchema,
      responses: {
        201: z.custom<Semester>(),
      }
    },
    setActive: {
      method: 'PATCH' as const,
      path: '/api/semesters/:id/active' as const,
      responses: {
        200: z.custom<Semester>(),
      }
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/semesters/:id' as const,
      input: insertSemesterSchema.partial(),
      responses: {
        200: z.custom<Semester>(),
      }
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/semesters/:id' as const,
      responses: {
        204: z.undefined(),
      }
    }
  },
  courses: {
    list: {
      method: 'GET' as const,
      path: '/api/courses' as const,
      responses: {
        200: z.array(z.custom<Course>()),
      }
    },
    create: {
      method: 'POST' as const,
      path: '/api/courses' as const,
      input: insertCourseSchema,
      responses: {
        201: z.custom<Course>(),
      }
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/courses/:id' as const,
      input: insertCourseSchema.partial(),
      responses: {
        200: z.custom<Course>(),
      }
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/courses/:id' as const,
      responses: {
        204: z.undefined(),
      }
    }
  },
  preferences: {
    list: {
      method: 'GET' as const,
      path: '/api/preferences' as const,
      responses: {
        200: z.array(z.custom<Preference>()),
      }
    },
    create: {
      method: 'POST' as const,
      path: '/api/preferences' as const,
      input: insertPreferenceSchema,
      responses: {
        201: z.custom<Preference>(),
      }
    }
  },
  deadlines: {
    list: {
      method: 'GET' as const,
      path: '/api/deadlines' as const,
      responses: {
        200: z.array(z.custom<Deadline>()),
      }
    },
    create: {
      method: 'POST' as const,
      path: '/api/deadlines' as const,
      input: insertDeadlineSchema,
      responses: {
        201: z.custom<Deadline>(),
      }
    }
  },
  dashboard: {
    adminStats: {
      method: 'GET' as const,
      path: '/api/admin/stats' as const,
      responses: {
        200: z.object({
          totalFaculty: z.number(),
          totalSubmissions: z.number(),
          pendingSubmissions: z.number(),
          courseDemand: z.array(z.object({ courseCode: z.string(), demand: z.number() })),
          submissionTrends: z.array(z.object({ date: z.string(), submissions: z.number() }))
        }),
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
