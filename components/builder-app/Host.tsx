"use client";

import { MemoryRouter } from "react-router-dom";
import App from "./App.jsx";

export default function Host({ route }: { route: string }) {
  return (
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}
