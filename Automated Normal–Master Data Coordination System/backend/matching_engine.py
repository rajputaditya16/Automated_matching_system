import pandas as pd
import numpy as np
import uuid

class MatchingEngine:
    def __init__(self):
        pass

    @staticmethod
    def normalize_text(text):
        if pd.isna(text):
            return ""
        return str(text).strip().lower()

    def generate_next_variant_id(self, count: int) -> list:
        """
        Generates 'count' unique variant IDs using UUID to ensure collision safety without
        needing to scan the entire existing dataset for max sequence.
        Format: VAR-<8-char-hash> (e.g., VAR-A1B2C3D4)
        """
        new_ids = []
        for _ in range(count):
            # Using uuid4 short hash for readability + uniqueness
            uid = str(uuid.uuid4())[:8].upper()
            new_ids.append(f"VAR-{uid}")
        return new_ids

    def run_matching(self, normal_df: pd.DataFrame, master_df: pd.DataFrame, mapping: dict):
        """
        Executes the matching logic and assigns variant_ids.
        Returns: Tuple(result_df, summary_stats)
        """
        # 1. Prepare Data
        norm_copy = normal_df.copy()
        mast_copy = master_df.copy()

        # 2. Check explicitly for variant_id in Master
        if 'variant_id' not in mast_copy.columns:
            # If Master doesn't have ID, we can treat it as needing generation?
            # But requirement says Master HAS variant_id.
            # We will create a dummy one if missing for safety to avoid crash
            mast_copy['variant_id'] = [f"MST-{str(uuid.uuid4())[:8]}" for _ in range(len(mast_copy))]

        # 3. Create Normalization Key Columns
        left_on = []
        right_on = []
        
        for norm_col, mast_col in mapping.items():
            norm_key = f"_norm_{norm_col}"
            mast_key = f"_norm_{mast_col}"
            
            norm_copy[norm_key] = norm_copy[norm_col].apply(self.normalize_text)
            mast_copy[mast_key] = mast_copy[mast_col].apply(self.normalize_text)
            
            left_on.append(norm_key)
            right_on.append(mast_key)

        # 4. Perform Left Join
        cols_to_use_from_master = list(set(right_on + ['variant_id']))
        
        merged = pd.merge(
            norm_copy,
            mast_copy[cols_to_use_from_master],
            left_on=left_on,
            right_on=right_on,
            how="left",
            suffixes=("", "_master_match")
        )

        # 5. Assign Variant IDs
        # Identify rows needing new IDs (where Master match failed)
        mask_needs_new_id = merged['variant_id'].isna()
        count_new_needed = mask_needs_new_id.sum()
        
        # Generator New Unique IDs
        new_ids = self.generate_next_variant_id(count_new_needed)
        
        # Assign
        merged.loc[mask_needs_new_id, 'variant_id'] = new_ids
        
        # 6. Cleanup
        final_cols = [c for c in merged.columns if not c.startswith('_norm_')]
        result_df = merged[final_cols]
        
        # 7. Statistics
        stats = {
            "total_records": len(normal_df),
            "matched_records": len(normal_df) - count_new_needed,
            "unmatched_records": int(count_new_needed),
            "new_ids_generated": int(count_new_needed)
        }
        
        return result_df, stats
