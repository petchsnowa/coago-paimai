import React, { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import StationField from "../apps/web/src/StationField";
afterEach(cleanup);
function Sample({ province = "แม่ฮ่องสอน" }: { province?: string }) {
  const [value, setValue] = useState("");
  return <StationField province={province} value={value} onChange={setValue} />;
}
it("offers Pai as a destination within Mae Hong Son and allows adding a meeting point", () => {
  render(<Sample />);
  fireEvent.change(
    screen.getByRole("combobox", { name: "เลือกสถานีขนส่งปลายทาง" }),
    { target: { value: "ปาย (ท่ารถ)" } },
  );
  expect(screen.getByLabelText("จุดส่ง", { exact: true })).toHaveValue(
    "ปาย (ท่ารถ)",
  );
  fireEvent.change(screen.getByLabelText("จุดส่ง", { exact: true }), {
    target: { value: "ปาย (ท่ารถ) จุดนัดพบด้านหน้า" },
  });
  expect(screen.getByLabelText("จุดส่ง", { exact: true })).toHaveValue(
    "ปาย (ท่ารถ) จุดนัดพบด้านหน้า",
  );
});
it("supports custom destinations even without a verified station list", () => {
  render(<Sample province="บึงกาฬ" />);
  expect(
    screen.queryByRole("option", { name: "ปาย (ท่ารถ)" }),
  ).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("จุดส่ง", { exact: true }), {
    target: { value: "สถานีขนส่งที่ตกลงกัน" },
  });
  expect(screen.getByLabelText("จุดส่ง", { exact: true })).toHaveValue(
    "สถานีขนส่งที่ตกลงกัน",
  );
});
it("allows a driver to choose the named pickup station used by same-route fare references", () => {
  const Wrapper = () => {
    const [value, setValue] = useState("");
    return (
      <StationField
        kind="pickup"
        province="เชียงใหม่"
        value={value}
        onChange={setValue}
      />
    );
  };
  render(<Wrapper />);
  fireEvent.change(
    screen.getByRole("combobox", { name: "เลือกสถานีขนส่งต้นทาง" }),
    { target: { value: "สถานีขนส่งอาเขตเชียงใหม่" } },
  );
  expect(screen.getByLabelText("จุดนัดรับ", { exact: true })).toHaveValue(
    "สถานีขนส่งอาเขตเชียงใหม่",
  );
});
