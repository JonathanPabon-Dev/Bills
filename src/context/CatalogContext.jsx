import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import AdminService from "../api/AdminService";
import { useAuth } from "../hooks/useAuth";
import { billNameList, methodsList } from "../utils/utils";

const defaultCatalogRows = [
  ...billNameList.map(({ value, name }) => ({
    kind: "billName",
    value,
    name,
  })),
  ...methodsList.map(({ value, name }) => ({
    kind: "paymentMethod",
    value,
    name,
  })),
];

export const CatalogContext = createContext({
  billNames: billNameList,
  paymentMethods: methodsList,
  refreshCatalogs: () => {},
});

const splitCatalogs = (rows = []) => {
  const billNames = [];
  const paymentMethods = [];
  for (const row of rows) {
    const item = { value: row.value, name: row.name };
    if (row.kind === "billName") billNames.push(item);
    if (row.kind === "paymentMethod") paymentMethods.push(item);
  }
  return { billNames, paymentMethods };
};

export const CatalogProvider = ({ children }) => {
  const { session } = useAuth();
  const userId = session?.user?.id ?? null;
  const [billNames, setBillNames] = useState(billNameList);
  const [paymentMethods, setPaymentMethods] = useState(methodsList);

  const refreshCatalogs = useCallback(async () => {
    try {
      let rows = await AdminService.getCatalogs();
      if (rows.length === 0) {
        try {
          await AdminService.seedDefaultCatalogs(defaultCatalogRows);
        } catch (seedError) {
          console.error("Error seeding default catalogs:", seedError);
        }
        rows = await AdminService.getCatalogs();
      }
      const next = splitCatalogs(rows);
      setBillNames(next.billNames);
      setPaymentMethods(next.paymentMethods);
      return rows;
    } catch (error) {
      console.error("Error fetching catalogs:", error);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      setBillNames(billNameList);
      setPaymentMethods(methodsList);
      return;
    }
    refreshCatalogs();
  }, [userId, refreshCatalogs]);

  const value = useMemo(
    () => ({ billNames, paymentMethods, refreshCatalogs }),
    [billNames, paymentMethods, refreshCatalogs],
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
};

CatalogProvider.propTypes = {
  children: PropTypes.node,
};
