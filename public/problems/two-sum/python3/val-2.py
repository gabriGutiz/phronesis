import contextlib
import io
import json

#**#
# ^ USER CODE TOKEN - CODE MUST BE PASTED HERE

test_input = ([2, 5, 5, 11], 10, [1, 2])

result = {
    "passed": True,
    "input": [
        { "name": "nums", "value": "[2,5,5,11]" },
        { "name": "target", "value": "10" }
    ],
    "output": ""
}

nums, target, expected_output = test_input
with contextlib.redirect_stdout(io.StringIO()):
    user_result = twoSum(nums, target)

result["passed"] = user_result == expected_output
result["output"] = str(user_result)

print(json.dumps(result))
