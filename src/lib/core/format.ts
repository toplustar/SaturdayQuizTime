const pad = (n: number, padZero: boolean) => (padZero && n < 10 ? "0" + n : n);

export const format_time = (seconds: number, padZero = true) =>
  `${pad(Math.floor(seconds / 60), padZero)}:${pad(seconds % 60, true)}`;
