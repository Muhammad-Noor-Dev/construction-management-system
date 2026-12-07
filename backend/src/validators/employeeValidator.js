const { z } = require("zod");

const normalizeCnic = value => value.replace(/\D/g, "").replace(/^(\d{5})(\d{7})(\d)$/, "$1-$2-$3");
const validCnic = value => /^(?:\d{13}|\d{5}-\d{7}-\d)$/.test(value);
const normalizePhone = value => {
    const digits = value.replace(/\D/g, "");
    const national = digits.startsWith("92") ? digits.slice(2) : digits.startsWith("0") ? digits.slice(1) : digits;
    return `+92 ${national.slice(0, 3)} ${national.slice(3)}`;
};
const validPhone = value => /^[+0-9()\s-]+$/.test(value) && (() => {
    const digits = value.replace(/\D/g, "");
    return /^03\d{9}$/.test(digits) || /^923\d{9}$/.test(digits);
})();

const employeeFields = {
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100, "Full name must not exceed 100 characters"),
    cnic: z.string().trim().refine(validCnic, "Enter a valid 13-digit Pakistani CNIC (XXXXX-XXXXXXX-X)").transform(normalizeCnic),
    phone: z.string().trim().refine(validPhone, "Enter a valid Pakistani mobile number (03XXXXXXXXX or +923XXXXXXXXX)").transform(normalizePhone).nullable().optional(),
    email: z.string().trim().email("Please provide a valid email address").max(150, "Email must not exceed 150 characters").nullable().optional(),
    address: z.string().trim().max(500, "Address must not exceed 500 characters").nullable().optional(),
    jobTitle: z.string().trim().min(2, "Job title must be at least 2 characters").max(100, "Job title must not exceed 100 characters"),
    paymentType: z.enum(["Monthly Salaried", "Daily Rate"], { error: "Payment type must be either Monthly Salaried or Daily Rate" }),
    monthlyGross: z.coerce.number().positive("Monthly gross must be greater than 0").nullable().optional(),
    dailyRate: z.coerce.number().positive("Daily rate must be greater than 0").nullable().optional(),
    hireDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Hire date must be in YYYY-MM-DD format").nullable().optional()
};

const createEmployeeSchema = z.object(employeeFields);
const updateEmployeeSchema = z.object(employeeFields);

module.exports = { createEmployeeSchema, updateEmployeeSchema };