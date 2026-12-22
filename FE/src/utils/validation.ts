import { z } from 'zod';

const vnPhoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;
// Khop chinh xac STRONG_PASSWORD_PATTERN cua BE (BE/src/auth/dto/auth.dto.ts)
export const strongPasswordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,72}$/;
export const STRONG_PASSWORD_MESSAGE =
  'Mật khẩu dài 8–72 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt';

export const loginSchema = z.object({
  email: z.string().trim().email('Email không đúng định dạng'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(72, 'Mật khẩu tối đa 72 ký tự'),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Họ tên tối thiểu 2 ký tự')
      .max(100, 'Họ tên tối đa 100 ký tự'),
    email: z.string().trim().email('Email không đúng định dạng'),
    phone: z
      .string()
      .trim()
      .optional()
      .refine((value) => !value || vnPhoneRegex.test(value), {
        message: 'Số điện thoại không đúng định dạng (10 số bắt đầu bằng 0)',
      }),
    password: z.string().regex(strongPasswordRegex, STRONG_PASSWORD_MESSAGE),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Xác nhận mật khẩu không khớp',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Email không đúng định dạng'),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(32, 'Mã đặt lại mật khẩu không hợp lệ'),
    newPassword: z.string().regex(strongPasswordRegex, STRONG_PASSWORD_MESSAGE),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Xác nhận mật khẩu mới không khớp',
    path: ['confirmPassword'],
  });

export const shippingSchema = z.object({
  recipientName: z.string().trim().min(2, 'Vui lòng nhập họ tên người nhận'),
  phone: z
    .string()
    .trim()
    .regex(vnPhoneRegex, 'Số điện thoại không đúng định dạng (10 số bắt đầu bằng 0)'),
  address: z.string().trim().min(8, 'Vui lòng nhập địa chỉ giao hàng chi tiết'),
  note: z.string().optional(),
});

export const editProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên không được để trống'),
  email: z.string().trim().email('Email không hợp lệ'),
  phone: z.string().trim().regex(vnPhoneRegex, 'Số điện thoại không hợp lệ'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z.string().regex(strongPasswordRegex, STRONG_PASSWORD_MESSAGE),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['newPassword'],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Xác nhận mật khẩu mới không khớp',
    path: ['confirmPassword'],
  });
