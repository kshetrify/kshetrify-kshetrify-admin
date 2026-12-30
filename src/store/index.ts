import { configureStore } from "@reduxjs/toolkit";
import { useSelector } from "react-redux";
import { api } from "@/api";
import type { Mode } from "@/lib/server/config";
import shelf, { type Shelf } from "./shelf";

export const makeStore = (mode: Mode) =>
  configureStore({
    reducer: { [api.reducerPath]: api.reducer, shelf },
    middleware: (d) => d({ thunk: { extraArgument: { mode } } }).concat(api.middleware),
  });

export const useShelf = () => useSelector((s: { shelf: Shelf }) => s.shelf);
