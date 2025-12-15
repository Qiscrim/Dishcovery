"""
Debug Script: Inspect Roboflow Workflow Response
This will show you EXACTLY what your workflow is returning
"""

import os
import json
from pathlib import Path
from dotenv import load_dotenv
from inference_sdk import InferenceHTTPClient

# Load environment
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Configuration
ROBOFLOW_API_KEY = os.environ.get('ROBOFLOW_API_KEY', '')
ROBOFLOW_API_URL = os.environ.get('ROBOFLOW_API_URL', 'http://localhost:9001')
WORKSPACE_NAME = os.environ.get('ROBOFLOW_WORKSPACE', 'dishcovery-psy06')
WORKFLOW_ID = os.environ.get('ROBOFLOW_WORKFLOW_ID', 'custom-workflow-2')

# Test image path
TEST_IMAGE = "path/to/your/Fridge1.jpg"  # UPDATE THIS

def debug_workflow():
    """Debug the workflow response"""
    print("=" * 80)
    print("🔍 ROBOFLOW WORKFLOW DEBUG")
    print("=" * 80)
    print(f"Workspace: {WORKSPACE_NAME}")
    print(f"Workflow: {WORKFLOW_ID}")
    print(f"Test Image: {TEST_IMAGE}")
    print()
    
    # Initialize client
    client = InferenceHTTPClient(
        api_url=ROBOFLOW_API_URL,
        api_key=ROBOFLOW_API_KEY
    )
    
    # Run workflow
    print("🤖 Running workflow...")
    result = client.run_workflow(
        workspace_name=WORKSPACE_NAME,
        workflow_id=WORKFLOW_ID,
        images={"image": TEST_IMAGE},
        use_cache=False  # Disable cache for debugging
    )
    
    print("✅ Workflow complete!\n")
    
    # Print FULL result structure
    print("=" * 80)
    print("📊 FULL WORKFLOW RESULT (RAW)")
    print("=" * 80)
    print(json.dumps(result, indent=2, default=str))
    print()
    
    # Analyze structure
    print("=" * 80)
    print("🔍 STRUCTURE ANALYSIS")
    print("=" * 80)
    print(f"Type: {type(result)}")
    
    if isinstance(result, list):
        print(f"Length: {len(result)}")
        print("\nItems in list:")
        for i, item in enumerate(result):
            print(f"\n  Item {i}:")
            print(f"    Type: {type(item)}")
            if isinstance(item, dict):
                print(f"    Keys: {list(item.keys())}")
                
                # Check for Gemini output
                if 'google_gemini' in item:
                    print(f"    Has google_gemini block")
                    gemini_data = item['google_gemini']
                    if isinstance(gemini_data, dict):
                        print(f"      Gemini keys: {list(gemini_data.keys())}")
                        if 'output' in gemini_data:
                            print(f"      Output preview: {gemini_data['output'][:200]}...")
                
                # Check for predictions
                if 'predictions' in item:
                    preds = item['predictions']
                    print(f"    Has predictions: {len(preds) if isinstance(preds, list) else 'not a list'}")
                    if isinstance(preds, list) and len(preds) > 0:
                        print(f"      First prediction: {preds[0]}")
    
    elif isinstance(result, dict):
        print(f"Keys: {list(result.keys())}")
        for key, value in result.items():
            print(f"\n  {key}:")
            print(f"    Type: {type(value)}")
            if isinstance(value, list):
                print(f"    Length: {len(value)}")
                if len(value) > 0:
                    print(f"    First item: {value[0]}")
    
    print("\n" + "=" * 80)
    print("💡 INTERPRETATION")
    print("=" * 80)
    
    if isinstance(result, list) and len(result) == 1:
        print("⚠️  ISSUE FOUND: Workflow is only returning 1 result item")
        print()
        print("This means your Roboflow workflow is configured to:")
        print("  1. Only detect one ingredient, OR")
        print("  2. Return a single aggregated result")
        print()
        print("SOLUTION:")
        print("  → Check your Roboflow workflow configuration")
        print("  → Make sure the Gemini prompt asks for ALL ingredients")
        print("  → Verify the output format expects a list/array")
    
    elif isinstance(result, list) and len(result) > 1:
        print("✅ Workflow returning multiple items - this is good!")
    
    else:
        print("🤔 Unexpected result structure")
        print("   Check the raw output above for debugging")

if __name__ == "__main__":
    try:
        debug_workflow()
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()