export const dummyVolunteerDataset = [
  {
    email: 'aarav.volunteer@example.com',
    certifications: 4,
    attendanceRate: 94,
    completedEvents: 11,
    eventTypeExperience: {
      environment: 9,
      education: 6,
      health: 3,
      community: 7,
    },
  },
  {
    email: 'isha.volunteer@example.com',
    certifications: 2,
    attendanceRate: 87,
    completedEvents: 7,
    eventTypeExperience: {
      environment: 3,
      education: 9,
      health: 8,
      community: 6,
    },
  },
  {
    email: 'rohan.volunteer@example.com',
    certifications: 6,
    attendanceRate: 91,
    completedEvents: 14,
    eventTypeExperience: {
      environment: 8,
      education: 4,
      health: 7,
      community: 9,
    },
  },
  {
    email: 'meera.volunteer@example.com',
    certifications: 3,
    attendanceRate: 82,
    completedEvents: 6,
    eventTypeExperience: {
      environment: 4,
      education: 7,
      health: 9,
      community: 5,
    },
  },
  {
    email: 'dev.volunteer@example.com',
    certifications: 1,
    attendanceRate: 76,
    completedEvents: 4,
    eventTypeExperience: {
      environment: 6,
      education: 5,
      health: 2,
      community: 8,
    },
  },
];

export function getDummyVolunteerProfile(email) {
  if (!email) return null;
  const normalized = email.toLowerCase().trim();
  return dummyVolunteerDataset.find((v) => v.email === normalized) || null;
}
