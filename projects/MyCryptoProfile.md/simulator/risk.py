class RiskProfile:
    def __init__(self, tolerance_score):
        """
        Risk profile based on a score from 1 (most conservative) to 10 (most aggressive).
        """
        self.tolerance_score = max(1, min(10, tolerance_score))

    @property
    def expected_return(self):
        # Base return 3% plus up to 7% for max risk (total 10%)
        return 0.03 + ((self.tolerance_score - 1) / 9.0) * 0.07

    @property
    def volatility(self):
        # Base volatility 2% plus up to 18% for max risk (total 20%)
        return 0.02 + ((self.tolerance_score - 1) / 9.0) * 0.18
