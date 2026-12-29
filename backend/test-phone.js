// Checks phone validation on all three models. Uses no database.
const mongoose = require('mongoose');

const owner = '507f1f77bcf86cd799439011';
const cases = [
    ['Valid 10-digit number', '9876543210', true],
    ['Valid +91 with spaces', '+91 98765 43210', true],
    ['Valid with brackets and hyphens', '(020) 2765-4321', true],
    ['Fewer than 10 digits', '78654', false],
    ['More than 15 digits', '1234567890123456', false],
    ['Alphabetic characters', '98765abcde', false],
    ['Empty phone', '', true]
];
let passed = 0, failed = 0;

const isValid = (doc) => doc.validate().then(() => true, () => false);
const check = (label, ok) => {
    ok ? passed++ : failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
};

const main = async () => {
    for (const name of ['Company', 'Contact', 'Lead']) {
        const Model = require(`./models/${name}`);
        console.log(`\n--- ${name} ---`);
        for (const [label, phone, expected] of cases) {
            check(label, (await isValid(new Model({ name: 'Test', owner, phone }))) === expected);
        }
        const existing = Model.hydrate({ _id: owner, name: 'Test', owner, phone: '9876543210' });
        existing.set({ phone: '123' });
        check('Update with an invalid phone is rejected', !(await isValid(existing)));
                for (const [label, phone] of [['Update to a valid phone', '+91 98765 43210'], ['Update to an empty phone', '']]) {
            const doc = Model.hydrate({ _id: owner, name: 'Test', owner, phone: '9876543210' });
            doc.set({ phone });
            check(`${label} is accepted`, await isValid(doc));
        }
    }
    console.log(`\nRESULT: ${passed} passed, ${failed} failed`);
    if (failed) process.exitCode = 1;
};

main().finally(() => mongoose.disconnect());
