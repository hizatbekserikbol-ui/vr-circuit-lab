export const RESISTOR_VALUE = 10;
export const LAMP_RESISTANCE = 20;
export const TOTAL_RESISTANCE = RESISTOR_VALUE + LAMP_RESISTANCE;
export const MAX_VOLTAGE = 12;
export const MAX_CURRENT = MAX_VOLTAGE / TOTAL_RESISTANCE;
export const MAX_LAMP_POWER = MAX_CURRENT * MAX_CURRENT * LAMP_RESISTANCE;

export function calculateCircuit(voltage, switchOn) {
  if (!switchOn || voltage <= 0) {
    return {
      current: 0,
      power: 0,
      totalResistance: TOTAL_RESISTANCE,
      warning: voltage >= 11 ? 'АНХААР: Өндөр хүчдэл тохируулсан байна (Switch OFF)' : '',
    };
  }

  const current = voltage / TOTAL_RESISTANCE;
  const power = current * current * LAMP_RESISTANCE;
  const warning =
    voltage >= 11
      ? 'АНХААР: Хэт ачаалал! Хүчдэл болон чадал дээд хязгаарт ойртлоо'
      : '';

  return {
    current,
    power,
    totalResistance: TOTAL_RESISTANCE,
    warning,
  };
}