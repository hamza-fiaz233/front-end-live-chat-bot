/** Maps Firebase error codes to friendly, actionable messages. */
export function friendlyFirebaseError(error) {
  const code = error?.code ?? '';
  switch (code) {
    case 'permission-denied':
      return 'Permission denied by Firestore. Make sure the rules in firestore.rules are deployed (firebase deploy --only firestore:rules).';
    case 'unavailable':
      return "Can't reach the chat server right now. Check your connection — we'll reconnect automatically.";
    case 'failed-precondition':
      return 'Firestore is not ready. Make sure a Firestore database has been created for this Firebase project.';
    case 'not-found':
      return 'Firestore database not found. Create a Firestore database in the Firebase console.';
    case 'resource-exhausted':
      return 'The Firebase usage quota has been exceeded. Please try again later.';
    case 'unauthenticated':
    case 'invalid-argument':
    case 'invalid-api-key':
      return 'Firebase rejected the request. Double-check the values in your .env file.';
    case 'deadline-exceeded':
      return 'The request took too long. Please try again.';
    default:
      return 'Something went wrong while talking to Firebase. Please try again.';
  }
}
