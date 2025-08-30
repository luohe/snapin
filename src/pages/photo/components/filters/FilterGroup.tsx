import type { ReactNode } from "react";

const FilterGroup = (props: { children: ReactNode }) => {
  return (
    <div className="adjustment-group">
      {props.children}
    </div>
  );
};

export default FilterGroup;