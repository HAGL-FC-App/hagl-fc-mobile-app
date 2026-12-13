import { z } from 'zod';

const vnPhoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;

export const loginSchema = z.object({
  email: z.string().trim().email('Email không đúng định dạng'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

export const shippingSchema = z.object({
  recipientName: z.string().trim().min(2, 'Vui lòng nhập họ tên người nhận'),
  phone: z.string().trim().regex(vnPhoneRegex, 'Số điện thoại không đúng định dạng (10 số bắt đầu bằng 0)'),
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
    currentPassword: z.string().min(6, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z.string().min(8, 'Mật khẩu mới tối thiểu 8 ký tự'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Xác nhận mật khẩu mới không khớp',
    path: ['confirmPassword'],
  });
