const students = [
  {
    id: "101",
    name: "Manav",
    email: "manav@gmail.com",
    course: "B.Tech CSE",
  },
  {
    id: "102",
    name: "Rahul",
    email: "rahul@gmail.com",
    course: "B.Tech IT",
  },
  {
    id: "103",
    name: "Amit",
    email: "amit@gmail.com",
    course: "B.Tech CSE",
  },
];

// Simulate database query
export async function getStudentFromDatabase(id) {
  console.log("Fetching student from database...");

  // Simulate database delay
  await new Promise((resolve) => setTimeout(resolve, 2000));

  const student = students.find((student) => student.id === id);

  return student || null;
}

// Simulate database update
export async function updateStudentInDatabase(id, data) {
  const student = students.find((student) => student.id === id);

  if (!student) {
    return null;
  }

  Object.assign(student, data);

  return student;
}

// Simulate database delete
export async function deleteStudentFromDatabase(id) {
  const index = students.findIndex((student) => student.id === id);

  if (index === -1) {
    return false;
  }

  students.splice(index, 1);

  return true;
}
