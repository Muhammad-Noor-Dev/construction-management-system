const { z } = require("zod");

const normalizePhone = value => {
    const digits = value.replace(/\D/g, "");
    const national = digits.startsWith("92") ? digits.slice(2) : digits.startsWith("0") ? digits.slice(1) : digits;
    return `+92 ${national.slice(0, 3)} ${national.slice(3)}`;
};
const phoneSchema = z.preprocess(
    value => value === "" ? null : value,
    z.string().trim()
        .refine(value => /^[+0-9()\s-]+$/.test(value) && (() => {
            const digits = value.replace(/\D/g, "");
            return /^03\d{9}$/.test(digits) || /^923\d{9}$/.test(digits);
        })(), "Enter a valid Pakistani mobile number (03XXXXXXXXX or +923XXXXXXXXX)")
        .transform(normalizePhone)
        .nullable()
        .optional()
);

const clientFields = {
    name: z.string().trim().min(2, "Client name must be at least 2 characters").max(200, "Client name must not exceed 200 characters"),
    email: z.string().trim().email("Please provide a valid email address").max(150, "Email must not exceed 150 characters").nullable().optional(),
    phone: phoneSchema,
    address: z.string().trim().max(500, "Address must not exceed 500 characters").nullable().optional()
};

const createClientSchema = z.object(clientFields);
const updateClientSchema = z.object(clientFields);

module.exports = { createClientSchema, updateClientSchema };