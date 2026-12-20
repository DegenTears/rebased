class Portfolio:
    def __init__(self, initial_balance, risk_profile, annual_contribution=0):
        self.initial_balance = initial_balance
        self.balance = initial_balance
        self.risk_profile = risk_profile
        self.annual_contribution = annual_contribution
        self.taxable_income = 0

    def reset(self):
        self.balance = self.initial_balance
        self.taxable_income = 0

    @property
    def expected_return(self):
        return self.risk_profile.expected_return

    @property
    def volatility(self):
        return self.risk_profile.volatility

    def apply_return(self, return_rate):
        growth = self.balance * return_rate
        self.balance += growth
        # Simplified: all positive growth is considered taxable income for this period
        if growth > 0:
            self.taxable_income = growth
        else:
            self.taxable_income = 0

    def add_cash_flow(self, amount):
        self.balance += amount
        if self.balance < 0:
            self.balance = 0
