export const STUDENT_RECOVERY_QUESTIONS = [
  ["color", "Favorite color", ["Aqua", "Black (it's a shade, not a color!)", "Blue", "Green", "Orange", "Pink", "Purple", "Red", "Teal", "Yellow", "Other"]],
  ["food", "Favorite food", ["Burgers", "Burritos", "Cereal", "Chicken", "Cookies", "Dumplings", "Eggs", "Fish", "French fries", "Fruit", "Grilled cheese", "Ice cream", "Mac and cheese", "Noodles", "Pancakes", "Pasta", "Pizza", "Popcorn", "Potatoes", "Quesadillas", "Rice", "Salad", "Sandwich", "Soup", "Sushi", "Tacos", "Vegetables", "Waffles", "Yogurt", "Other"]],
  ["season", "Favorite season", ["Spring", "Summer", "Fall", "Winter"]],
];

export function validRecoveryAnswers(answers) {
  return STUDENT_RECOVERY_QUESTIONS.every(([key, , options]) => options.includes(answers?.[key]));
}
