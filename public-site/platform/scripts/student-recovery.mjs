export const STUDENT_RECOVERY_QUESTIONS = [
  ["color", "Favorite color", ["Blue", "Green", "Orange", "Pink", "Purple", "Red", "Yellow", "Other"]],
  ["food", "Favorite food", ["Fruit", "Pasta", "Pizza", "Rice", "Sandwich", "Soup", "Tacos", "Other"]],
  ["season", "Favorite season", ["Spring", "Summer", "Fall", "Winter"]],
];

export function validRecoveryAnswers(answers) {
  return STUDENT_RECOVERY_QUESTIONS.every(([key, , options]) => options.includes(answers?.[key]));
}
