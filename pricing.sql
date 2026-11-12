CREATE TABLE Pricing (
    pricing_plan INT PRIMARY KEY,
    name VARCHAR(100),
    duration INT,
    rider_category VARCHAR(50),
    price DECIMAL(10,2),
    discount_percent DECIMAL(5,2),
    discount_valid_until DATE,
    is_active BOOLEAN,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (created_by) REFERENCES Users(user_id)
);