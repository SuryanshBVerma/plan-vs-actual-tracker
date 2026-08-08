"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const LockPolicy_1 = require("../../src/domain/services/LockPolicy");
const VarianceCalculator_1 = require("../../src/domain/services/VarianceCalculator");
describe('VarianceCalculator', () => {
    const calculator = new VarianceCalculator_1.VarianceCalculator();
    test.each([
        ['2026-01 Marketing', 5000, 4800, -200, -4],
        ['2026-01 Payroll', 20000, 20500, 500, 2.5],
        ['2026-02 Payroll', 20000, 19800, -200, -1],
    ])('%s calculates variance correctly', (_label, plan, actual, variance, variancePct) => {
        expect(calculator.calculate({ plan, actual })).toEqual({
            plan,
            actual,
            variance,
            variancePct,
        });
    });
    test('missing actual stays null instead of becoming zero', () => {
        expect(calculator.calculate({ plan: 5000, actual: null })).toEqual({
            plan: 5000,
            actual: null,
            variance: null,
            variancePct: null,
        });
    });
    test('zero plan never produces an invalid percentage', () => {
        expect(calculator.calculate({ plan: 0, actual: 100 })).toEqual({
            plan: 0,
            actual: 100,
            variance: 100,
            variancePct: null,
        });
    });
});
describe('LockPolicy', () => {
    test('allows writes for an open month', async () => {
        const reader = { isLocked: jest.fn().mockResolvedValue(false) };
        await expect(new LockPolicy_1.LockPolicy(reader).assertUnlocked('user-1', '2026-01')).resolves.toBeUndefined();
        expect(reader.isLocked).toHaveBeenCalledWith('user-1', '2026-01');
    });
    test('rejects writes for a locked month', async () => {
        const reader = { isLocked: jest.fn().mockResolvedValue(true) };
        await expect(new LockPolicy_1.LockPolicy(reader).assertUnlocked('user-1', '2026-01'))
            .rejects.toBeInstanceOf(LockPolicy_1.LockedPeriodError);
    });
});
