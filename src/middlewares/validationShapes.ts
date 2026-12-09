import * as yup from 'yup';

const regexPassword =
  /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[*!@#$%^&*(){}:;<>,.?~_=|+\-[\]/\\]).{6,64}$/;

const warningName = {
  max: 'Name is too long (max 60 characters)',
};

const warningEmail = {
  email: 'Wrong email',
  max: 'Email is too long (max 100 characters)',
  required: 'Need email',
};

const warningPassword = {
  matches:
    'Password must contain at least 1 lowercase letter, 1 uppercase letter, 1 digit, and 1 special character',
  min: 'Password should be min 6 characters',
  required: 'Need password',
};

const registerUserSchema = yup.object({
  body: yup.object({
    name: yup.string().trim().max(60, warningName.max).optional(),
    email: yup
      .string()
      .trim()
      .lowercase()
      .email(warningEmail.email)
      .max(100, warningEmail.max)
      .required(warningEmail.required),
    password: yup
      .string()
      .min(6, warningPassword.min)
      .matches(regexPassword, warningPassword.matches)
      .required(warningPassword.required),
  }),
});

const loginUserSchema = yup.object({
  body: yup.object({
    email: yup
      .string()
      .trim()
      .lowercase()
      .email(warningEmail.email)
      .required(warningEmail.required),
    password: yup.string().required(warningPassword.required),
  }),
});

const editUserSchema = yup.object({
  body: yup.object({
    name: yup.string().trim().max(60, warningName.max).optional(),
    email: yup
      .string()
      .trim()
      .lowercase()
      .email(warningEmail.email)
      .max(100, warningEmail.max)
      .optional(),
    password: yup.string().optional(),
    newPassword: yup
      .string()
      .transform((val) => (val === '' ? undefined : val))
      .min(6, warningPassword.min)
      .matches(regexPassword, warningPassword.matches)
      .optional(),
  }),
});

const changePasswordSchema = yup.object({
  body: yup.object({
    password: yup.string().required('Current password is required'),
    newPassword: yup
      .string()
      .min(6, warningPassword.min)
      .matches(regexPassword, warningPassword.matches)
      .required('New password is required'),
  }),
});

const uploadPhotoSchema = yup.object({
  body: yup.object({
    file: yup.string().trim().required('Image data URL is required'),
  }),
});

const removeUserSchema = yup.object({
  body: yup.object({
    email: yup.string().trim().lowercase().email(warningEmail.email).optional(),
    userId: yup.number().integer().positive().optional(),
  }),
});

const getAllUsersSchema = yup.object({
  query: yup.object({
    id: yup.number().integer().positive().optional(),
    name: yup.string().trim().optional(),
    email: yup.string().trim().optional(),
  }),
});

const toggleFavoriteSchema = yup.object({
  body: yup.object({
    bookId: yup.string().trim().required('bookId is required'),
  }),
});

const rateBookSchema = yup.object({
  body: yup.object({
    rate: yup.number().min(1).max(5).required('Rating is required'),
  }),
});

const postCommentSchema = yup.object({
  body: yup.object({
    text: yup.string().trim().min(1, 'Comment cannot be empty').max(2000).required('Text is required'),
  }),
});

const upsertCartItemSchema = yup.object({
  body: yup.object({
    variantId: yup.string().trim().optional(),
    bookId: yup.string().trim().optional(),
    coverType: yup.string().oneOf(['hard', 'paper']).optional(),
    quantity: yup.number().integer().min(0).max(99).optional(),
    delta: yup.number().integer().min(-99).max(99).optional(),
  }),
});

const mergeCartSchema = yup.object({
  body: yup.object({
    items: yup.array().optional(),
  }),
});

const uploadBookSchema = yup.object({
  body: yup.object({
    title: yup.string().trim().min(1, 'Title is required').max(255).required('Title is required'),
    author: yup.string().trim().min(1, 'Author is required').max(200).required('Author is required'),
    description: yup.string().max(10000).optional(),
    photo: yup.string().optional(),
    hardcover: yup.boolean().optional(),
    paperback: yup.boolean().optional(),
    hardPrice: yup.number().min(0).optional(),
    paperPrice: yup.number().min(0).optional(),
    hardStockCount: yup.number().integer().min(0).max(9999).optional(),
    paperStockCount: yup.number().integer().min(0).max(9999).optional(),
    available: yup.boolean().optional(),
    news: yup.boolean().optional(),
    bestsaller: yup.boolean().optional(),
    date: yup.string().max(32).optional(),
    genre: yup.array().of(yup.string().required()).optional(),
  }),
});

export {
  registerUserSchema,
  loginUserSchema,
  loginUserSchema as loginUserScheme,
  editUserSchema,
  changePasswordSchema,
  uploadPhotoSchema,
  removeUserSchema,
  getAllUsersSchema,
  getAllUsersSchema as getAllUsers,
  toggleFavoriteSchema,
  rateBookSchema,
  postCommentSchema,
  upsertCartItemSchema,
  mergeCartSchema,
  uploadBookSchema,
};
