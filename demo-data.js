// A fictional change request: the client asks for extra work mid-project.
window.makeDemoChange = (today) => ({
  project: "New website with online ordering",
  client: "Demo: Juniper Street Bakery",
  reference: "CR-02",
  date: today,
  currency: "USD",
  originalTotal: "3017.74",
  description: "DEMO DATA. Add a catering request form with date picker and email notifications, and a second language (Spanish) for the menu pages.",
  extraDays: "6",
  hours: [
    { id: "demo-h1", description: "Catering request form and notifications", hours: "8", rate: "75" },
    { id: "demo-h2", description: "Spanish menu pages: layout and setup", hours: "5.5", rate: "75" },
    { id: "demo-h3", description: "Extra round of design changes", hours: "3", rate: "75" }
  ],
  costs: [
    { id: "demo-c1", description: "Translation of menu text (outside translator)", amount: "180" },
    { id: "demo-c2", description: "Form plugin license, one year", amount: "49" }
  ]
});
