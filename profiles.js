var activeProfileId = 'lecture';
window.trafficProfiles = {
  lecture: { name: 'مثال المحاضرة', red: 60, green: 60, yellow: 5, continuous: false, arrivals: [100] },
  hybrid: { name: 'Hybrid · تمرين السكشن', red: 60, green: 60, yellow: 5, continuous: true, arrivals: [30, 90, 120, 140, 260], expected: [0, 35, 5, 0, 5], source: 'CPS_HYBRID_FIRST · صفحات 1–2' },
  A: { name: 'Quiz · Model A', red: 35, green: 45, yellow: 6, continuous: true, arrivals: [20, 55, 140, 150, 270], expected: [0, 31, 32, 22, 6], source: 'Quiz Model Answers · صفحة 1' },
  B: { name: 'Quiz · Model B', red: 50, green: 25, yellow: 9, continuous: true, arrivals: [62, 70, 100, 235, 310], expected: [22, 14, 0, 9, 18], source: 'Quiz Model Answers · صفحة 2' },
  C: { name: 'Quiz · Model C', red: 25, green: 55, yellow: 12, continuous: true, arrivals: [10, 60, 130, 160, 290], expected: [0, 32, 54, 24, 12], source: 'Quiz Model Answers · صفحة 3' },
  D: { name: 'Quiz · Model D', red: 55, green: 20, yellow: 4, continuous: true, arrivals: [40, 100, 140, 225, 330], expected: [0, 4, 0, 4, 4], source: 'Quiz Model Answers · صفحة 4' },
};
