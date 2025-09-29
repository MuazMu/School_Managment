/**
 * Grade calculation utilities for exam results
 */

const calculatePercentage = (obtainedMarks, totalMarks) => {
  if (totalMarks === 0) return 0;
  return Math.round((obtainedMarks / totalMarks) * 100 * 100) / 100;
};

const calculateGrade = (percentage, gradeRanges) => {
  // Default grade ranges if not provided
  const defaultGradeRanges = [
    { grade: 'A+', minPercentage: 90, maxPercentage: 100, gpa: 4.0 },
    { grade: 'A', minPercentage: 85, maxPercentage: 89, gpa: 3.7 },
    { grade: 'B+', minPercentage: 80, maxPercentage: 84, gpa: 3.3 },
    { grade: 'B', minPercentage: 75, maxPercentage: 79, gpa: 3.0 },
    { grade: 'C+', minPercentage: 70, maxPercentage: 74, gpa: 2.7 },
    { grade: 'C', minPercentage: 65, maxPercentage: 69, gpa: 2.3 },
    { grade: 'D+', minPercentage: 60, maxPercentage: 64, gpa: 2.0 },
    { grade: 'D', minPercentage: 55, maxPercentage: 59, gpa: 1.7 },
    { grade: 'F', minPercentage: 0, maxPercentage: 54, gpa: 0.0 }
  ];

  const ranges = gradeRanges || defaultGradeRanges;

  for (const range of ranges) {
    if (percentage >= range.minPercentage && percentage <= range.maxPercentage) {
      return {
        grade: range.grade,
        gpa: range.gpa
      };
    }
  }

  return { grade: 'F', gpa: 0.0 };
};

const calculateClassAverage = (results) => {
  if (!results || results.length === 0) return 0;

  const totalPercentage = results.reduce((sum, result) => {
    return sum + (result.percentage || 0);
  }, 0);

  return Math.round((totalPercentage / results.length) * 100) / 100;
};

const calculateMedian = (values) => {
  if (!values || values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
};

const calculateStandardDeviation = (values) => {
  if (!values || values.length === 0) return 0;

  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squaredDifferences = values.map(val => Math.pow(val - mean, 2));
  const variance = squaredDifferences.reduce((sum, val) => sum + val, 0) / values.length;

  return Math.sqrt(variance);
};

const calculatePercentile = (value, values) => {
  if (!values || values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const belowCount = sorted.filter(v => v < value).length;

  return Math.round((belowCount / sorted.length) * 100);
};

const calculateRanks = (results) => {
  if (!results || results.length === 0) return [];

  // Sort by percentage in descending order
  const sorted = [...results].sort((a, b) => b.percentage - a.percentage);

  let currentRank = 1;
  let previousPercentage = null;
  let sameRankCount = 0;

  const rankedResults = sorted.map((result, index) => {
    if (previousPercentage !== null && result.percentage < previousPercentage) {
      currentRank += sameRankCount + 1;
      sameRankCount = 0;
    } else if (result.percentage === previousPercentage) {
      sameRankCount++;
    } else if (index === 0) {
      // First student
      sameRankCount = 0;
    }

    previousPercentage = result.percentage;

    return {
      ...result,
      rank: currentRank,
      percentile: calculatePercentile(result.percentage, results.map(r => r.percentage))
    };
  });

  return rankedResults;
};

const calculateGradeDistribution = (results, gradeRanges) => {
  if (!results || results.length === 0) return {};

  const distribution = {};

  // Initialize all grades with 0
  const defaultGrades = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'];
  defaultGrades.forEach(grade => {
    distribution[grade] = 0;
  });

  // Count grades
  results.forEach(result => {
    if (result.grade) {
      distribution[result.grade] = (distribution[result.grade] || 0) + 1;
    } else {
      // Calculate grade if not present
      const gradeInfo = calculateGrade(result.percentage, gradeRanges);
      distribution[gradeInfo.grade] = (distribution[gradeInfo.grade] || 0) + 1;
    }
  });

  // Convert to percentages
  const total = results.length;
  const distributionPercentages = {};
  Object.keys(distribution).forEach(grade => {
    distributionPercentages[grade] = {
      count: distribution[grade],
      percentage: Math.round((distribution[grade] / total) * 100)
    };
  });

  return distributionPercentages;
};

const calculateSubjectWisePerformance = (results) => {
  const subjectStats = {};

  results.forEach(result => {
    if (!result.subject) return;

    if (!subjectStats[result.subject]) {
      subjectStats[result.subject] = {
        totalStudents: 0,
        totalMarks: 0,
        totalObtained: 0,
        passed: 0,
        failed: 0,
        percentages: []
      };
    }

    const stats = subjectStats[result.subject];
    stats.totalStudents++;
    stats.totalMarks += result.totalMarks || 0;
    stats.totalObtained += result.obtainedMarks || 0;
    stats.percentages.push(result.percentage || 0);

    if (result.status === 'pass') {
      stats.passed++;
    } else if (result.status === 'fail') {
      stats.failed++;
    }
  });

  // Calculate aggregates for each subject
  Object.keys(subjectStats).forEach(subject => {
    const stats = subjectStats[subject];
    stats.averagePercentage = calculateClassAverage(stats.percentages.map(p => ({ percentage: p })));
    stats.medianPercentage = calculateMedian(stats.percentages);
    stats.standardDeviation = calculateStandardDeviation(stats.percentages);
    stats.passPercentage = stats.totalStudents > 0
      ? Math.round((stats.passed / stats.totalStudents) * 100)
      : 0;
    delete stats.percentages; // Remove raw data
  });

  return subjectStats;
};

const calculateWeightedAverage = (marks, weights) => {
  if (!marks || !weights || marks.length !== weights.length) return 0;

  let totalWeightedMarks = 0;
  let totalWeight = 0;

  for (let i = 0; i < marks.length; i++) {
    totalWeightedMarks += marks[i] * weights[i];
    totalWeight += weights[i];
  }

  return totalWeight > 0 ? totalWeightedMarks / totalWeight : 0;
};

const calculateCGPA = (subjects) => {
  if (!subjects || subjects.length === 0) return 0;

  let totalCredits = 0;
  let totalGradePoints = 0;

  subjects.forEach(subject => {
    const credits = subject.credits || 1;
    const gpa = subject.gpa || 0;

    totalGradePoints += gpa * credits;
    totalCredits += credits;
  });

  return totalCredits > 0
    ? Math.round((totalGradePoints / totalCredits) * 100) / 100
    : 0;
};

const determinePassStatus = (percentage, passingPercentage = 40) => {
  return percentage >= passingPercentage ? 'pass' : 'fail';
};

const applyLatePenalty = (obtainedMarks, penaltyPercentage, maxPenalty) => {
  const penalty = (obtainedMarks * penaltyPercentage) / 100;
  const actualPenalty = maxPenalty ? Math.min(penalty, maxPenalty) : penalty;
  return Math.max(0, obtainedMarks - actualPenalty);
};

const validateMarks = (obtainedMarks, totalMarks) => {
  const errors = [];

  if (obtainedMarks === undefined || obtainedMarks === null) {
    errors.push('Obtained marks is required');
  }

  if (totalMarks === undefined || totalMarks === null) {
    errors.push('Total marks is required');
  }

  if (obtainedMarks < 0) {
    errors.push('Obtained marks cannot be negative');
  }

  if (totalMarks <= 0) {
    errors.push('Total marks must be greater than zero');
  }

  if (obtainedMarks > totalMarks) {
    errors.push('Obtained marks cannot exceed total marks');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

module.exports = {
  calculatePercentage,
  calculateGrade,
  calculateClassAverage,
  calculateMedian,
  calculateStandardDeviation,
  calculatePercentile,
  calculateRanks,
  calculateGradeDistribution,
  calculateSubjectWisePerformance,
  calculateWeightedAverage,
  calculateCGPA,
  determinePassStatus,
  applyLatePenalty,
  validateMarks
};