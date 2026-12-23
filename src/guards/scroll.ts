export const isNextButton = (t: string) => /next|siguiente|arrow-(right|down|left|up)|navigation-button/i.test(t);
export const reentry = (visits: number) => visits > 0 && visits % 5 === 0;
