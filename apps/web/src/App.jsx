import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { createWebApiClient } from "./api/client.js";
import { SidebarLayout } from "./components/SidebarLayout.jsx";
import { AuthPage } from "./pages/AuthPage.jsx";
import { ProfilesPage } from "./pages/ProfilesPage.jsx";
import { SavedWordsPage } from "./pages/SavedWordsPage.jsx";
import { StudyPage } from "./pages/StudyPage.jsx";
import { AccountPage } from "./pages/AccountPage.jsx";

const defaultClient = createWebApiClient();

export function App({ client = defaultClient }) {
  const [signedIn, setSignedIn] = useState(client.hasSession());

  async function handleSignOut() {
    await client.signOut();
    setSignedIn(false);
  }

  if (!signedIn) {
    return <AuthPage client={client} onSuccess={() => setSignedIn(true)} />;
  }

  return (
    <BrowserRouter>
      <SidebarLayout email={client.getEmail()} onSignOut={handleSignOut}>
        <Routes>
          <Route path="/profiles" element={<ProfilesPage client={client} />} />
          <Route path="/words" element={<SavedWordsPage client={client} />} />
          <Route path="/study" element={<StudyPage client={client} />} />
          <Route
            path="/account"
            element={<AccountPage client={client} onDeleted={() => setSignedIn(false)} />}
          />
          <Route path="*" element={<Navigate to="/profiles" replace />} />
        </Routes>
      </SidebarLayout>
    </BrowserRouter>
  );
}
