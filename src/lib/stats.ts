interface PredictionWithPoints {
  points: number | null;
}

export function computeStats(predictions: PredictionWithPoints[]) {
  const totalPoints = predictions.reduce((sum, p) => sum + (p.points || 0), 0);
  const correctResults = predictions.filter((p) => p.points !== null && p.points >= 1).length;
  const exactScores = predictions.filter((p) => p.points === 3).length;
  return { totalPoints, correctResults, exactScores };
}
