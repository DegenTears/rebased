class TaxCalculator:
    def __init__(self, brackets=None):
        """
        brackets: list of tuples (threshold, rate).
        E.g., [(10000, 0.1), (50000, 0.2), (float('inf'), 0.3)]
        """
        if brackets is None:
            # Default progressive brackets
            self.brackets = [
                (11000, 0.10),
                (44725, 0.12),
                (95375, 0.22),
                (182100, 0.24),
                (231250, 0.32),
                (578125, 0.35),
                (float('inf'), 0.37)
            ]
        else:
            self.brackets = brackets

    def calculate_taxes(self, income):
        if income <= 0:
            return 0

        tax = 0
        previous_threshold = 0

        for threshold, rate in self.brackets:
            if income > previous_threshold:
                taxable_amount = min(income, threshold) - previous_threshold
                tax += taxable_amount * rate
                previous_threshold = threshold
            else:
                break

        return tax
