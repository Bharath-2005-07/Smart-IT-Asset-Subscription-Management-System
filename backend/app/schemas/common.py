from typing import Literal

EmploymentStatus = Literal["Active", "Inactive"]

AssetCategory = Literal[
    "Laptop",
    "Desktop",
    "Mobile Phone",
    "Monitor",
    "Networking Equipment",
    "Accessories",
    "Other",
]

AssetStatus = Literal["Available", "Assigned", "Under Maintenance", "Retired"]

SubscriptionCategory = Literal[
    "Productivity Software",
    "Cloud Infrastructure",
    "Artificial Intelligence",
    "Developer Tools",
    "Security",
    "Domain and Hosting",
    "Communication",
    "Other",
]

BillingCycle = Literal["Monthly", "Quarterly", "Half-Yearly", "Yearly"]

SubscriptionStatus = Literal["Active", "Expired", "Cancelled"]
