export type Product = {
  id: string;
  name: string;
  brand: string;
  description: string;
  priceCents: number;
  inStock: boolean;
};

const p = (id: string, name: string, brand: string, priceCents: number, description: string, inStock = true): Product =>
  ({ id, name, brand, priceCents, description, inStock });

export const CATALOGUE: Product[] = [
  p("P001", "ThinkPad X1 Carbon", "Lenovo", 189900, "14 inch business Laptop, 1.1 kg"),
  p("P002", "ThinkPad T14", "Lenovo", 129900, "Robust 14 inch Laptop for the office"),
  p("P003", "IdeaPad Slim 5", "Lenovo", 79900, "Thin and light Laptop for students"),
  p("P004", "Yoga 7i", "Lenovo", 109900, "Convertible laptop with touch screen"),
  p("P005", "MacBook Air 13", "Apple", 119900, "Fanless Laptop with M-series chip"),
  p("P006", "MacBook Pro 14", "Apple", 199900, "Pro laptop for creative work"),
  p("P007", "XPS 13", "Dell", 129900, "Compact premium laptop"),
  p("P008", "Latitude 5440", "Dell", 109900, "Business Laptop with long battery life"),
  p("P009", "Inspiron 15", "Dell", 64900, "Everyday 15 inch laptop", false),
  p("P010", "EliteBook 840", "HP", 139900, "Secure business laptop"),
  p("P011", "Pavilion 15", "HP", 69900, "Affordable home Laptop"),
  p("P012", "Spectre x360", "HP", 159900, "Premium convertible laptop"),
  p("P013", "Zenbook 14 OLED", "Asus", 99900, "OLED Laptop, very light"),
  p("P014", "ROG Zephyrus G14", "Asus", 179900, "Gaming laptop with RTX graphics"),
  p("P015", "Swift Go 14", "Acer", 79900, "Light everyday laptop"),
  p("P016", "Laptop sleeve 14 inch", "Lenovo", 2999, "Padded sleeve, fits most 14 inch laptops"),
  p("P017", "Laptop stand", "Rain Design", 4999, "Aluminium stand for any Laptop"),
  p("P018", "ThinkPad USB-C Dock", "Lenovo", 24900, "Docking station, 100W power delivery"),
  p("P019", "USB-C Dock Pro", "Dell", 24900, "Thunderbolt dock for Dell laptops"),
  p("P020", "USB-C Travel Hub", "Anker", 3999, "7-in-1 hub, HDMI, SD card"),
  p("P021", "USB-C Charger 65W", "Anker", 4999, "GaN charger for phones and laptops"),
  p("P022", "USB-C Charger 100W", "Lenovo", 6999, "Fast charger for ThinkPad and other USB-C Laptops"),
  p("P023", "Magic Mouse", "Apple", 8999, "Wireless multi-touch mouse"),
  p("P024", "MX Master 3S", "Logitech", 10999, "Ergonomic mouse for Laptop and desktop"),
  p("P025", "MX Keys", "Logitech", 11999, "Wireless keyboard"),
  p("P026", "27 inch 4K monitor", "Dell", 39900, "USB-C monitor, charges your laptop"),
  p("P027", "ThinkVision 24", "Lenovo", 21900, "24 inch office monitor", false),
  p("P028", "Laptop backpack", "Samsonite", 8999, "Backpack with padded Laptop compartment"),
  p("P029", "Noise cancelling headphones", "Sony", 34900, "Over-ear, 30h battery"),
  p("P030", "Webcam 1080p", "Logitech", 6999, "Full HD webcam for laptop or monitor"),
];
