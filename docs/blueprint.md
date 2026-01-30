# **App Name**: SimorED

## Core Features:

- User Login: Login Component: implements logic to use the authentication service for login and handle outcomes
- Basic Menu Display: Display child's daily menu, Design the HTML template to show meal times and items in a static format.
- RTL and Hebrew Font Implementation: Configure the Angular project for RTL layout. Integrate a Hebrew font and apply it to the application. Ensure RTL styling is correctly applied to the login and child menu components.
- Firebase Integration: Install Firebase and the AngularFire library. Configure Firebase in the Angular environment for authentication and Firestore.
- Authentication Service: Create an Angular service for Firebase Authentication, including functions for user login (adapting to user ID later), basic registration, and logout.
- Firestore Data Modeling: Define the initial Firestore data structure. Create a 'users' collection with documents containing 'userId' (string), 'role' (string: 'child' or 'nutritionist'), and for child users, a 'nutritionistId' (string). Create a 'meals' collection with documents for daily meal plans, including 'childId' (string), 'date' (timestamp/date string), and a 'meals' array. Each object in the 'meals' array should have 'mealType' (string: 'Breakfast', etc.) and an 'items' array. Each object in the 'items' array should have 'name' (string) and 'servings' (string).
- Login Component: Create an Angular component for the login screen with input fields and a login button. Implement logic to use the authentication service for login and handle outcomes.
- Basic Routing: Set up Angular Routing with routes for login and a placeholder menu page. Implement navigation to the menu page upon successful login.
- Child Menu Component: Create an Angular component for displaying a child's daily menu. Design the HTML template to show meal times and items in a static format.
- Fetch and Display Child Data: In the child menu component, implement logic to fetch the current day's meal data for the logged-in child from Firestore, querying by 'childId' and date. Bind the fetched data to the component's template.
- Make Child Menu Interactive: Modify the child menu component's HTML to include checkboxes/toggles for meal items and input fields/text areas for comments. Use Angular signals for managing the state of these interactive elements.
- Persist Child Interactions to Firestore: Add logic to the child menu component to update the corresponding meal document in Firestore whenever a child checks off an item or adds a comment.
- Nutritionist View Setup: Create a new Angular component for the nutritionist's interface.
- Display Assigned Children: In the nutritionist component, fetch the logged-in nutritionist's ID. Query the 'users' collection for child users whose 'nutritionistId' matches the nutritionist's ID. Display the list of these children in the nutritionist's view.
- Child Selection for Nutritionist: Implement functionality for the nutritionist to select a child from the displayed list.
- Display Child Progress to Nutritionist: Either within the nutritionist component or a new component, display the selected child's daily meal plan, including the checked items and comments they have entered.
- Nutritionist Meal Plan Management: Develop components and services allowing nutritionists to create, edit, and assign daily meal plans for their children in Firestore.
- Reporting Feature: Create components and logic to generate progress reports for children over a defined period, summarizing meal consumption based on Firestore data.
- Report Sharing (Email Integration): Implement functionality to allow nutritionists to send generated reports via email (potentially using Firebase Extensions or a backend function).
- Parental Monitoring View: Create a view for parents to log in (linking to their child's account). Display their child's meal plan and progress reports.
- UI/UX Refinement and Accessibility: Conduct a comprehensive review and refinement of the application's user interface and user experience. Ensure consistency and ease of use. Implement accessibility standards (A11Y) throughout the app.
- Prepare for Android Deployment: Integrate the Angular project with a hybrid development tool like Capacitor or Cordova. Add and configure the Android platform.
- Build and Test Android APK: Build the Android project using the hybrid tool and Android Studio. Generate a deployable APK file. Perform thorough testing on Android devices to verify functionality and RTL correctness.

## Style Guidelines:

- Primary color: #B4D455 (a soft green) to promote health and calm
- Background color: #F0F4E6 (a very light desaturated green)
- Accent color: #7CA623 (a dark and saturated green)
- Body and headline font: 'PT Sans', a modern-looking humanist sans-serif.
- Right-to-Left (RTL) layout for the entire user interface to support the Hebrew language.