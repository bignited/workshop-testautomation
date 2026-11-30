export type Country = "BE" | "NL" | "FR" | "DE" | "LU";

/** The domain object used everywhere in our code. */
export type Customer = {
  id: string;
  name: string;
  email: string;
  country: Country;
  vip: boolean;
  birthYear: number;
};

/** The shape the legacy CRM API expects. */
export type CustomerDto = {
  customer_id: string;
  full_name: string;
  email_address: string;
  country_iso_numeric: string;
  vip_flag: "Y" | "N";
  birth_year: number;
};

const ISO_NUMERIC: Record<string, string> = {
  BE: "056",
  NL: "528",
  FR: "250",
  DE: "276",
};

export function toDto(c: Customer): CustomerDto {
  return {
    customer_id: c.id,
    full_name: c.name.trim(),
    email_address: c.email,
    country_iso_numeric: ISO_NUMERIC[c.country],
    vip_flag: c.vip ? "Y" : "N",
    birth_year: c.birthYear,
  };
}

export function fromDto(dto: CustomerDto): Customer {
  const country = Object.keys(ISO_NUMERIC).find((k) => ISO_NUMERIC[k] === dto.country_iso_numeric) as Country;
  return {
    id: dto.customer_id,
    name: dto.full_name,
    email: dto.email_address,
    country,
    vip: dto.vip_flag === "Y",
    birthYear: dto.birth_year,
  };
}
