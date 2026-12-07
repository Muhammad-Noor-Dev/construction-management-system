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

const contractorFields = {
    name: z.string().trim().min(1),
    specialization: z.string().trim().optional(),
    phone: phoneSchema,
    email: z.string().trim().email().optional(),
    address: z.string().trim().optional()
};

const createContractorSchema = z.object(contractorFields);
const updateContractorSchema = z.object(contractorFields);

module.exports = { createContractorSchema, updateContractorSchema };